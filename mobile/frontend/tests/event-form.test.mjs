import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import ts from 'typescript';

// Exercise the form and navigation callbacks without loading native UI modules.
function harness() {
  let cursor = 0;
  const state = [], dependencies = [], cleanups = [];
  let effects = [];
  const changed = (index, next) => !dependencies[index] || next.some((value, i) => value !== dependencies[index][i]);
  const react = {
    useState(initial) {
      const index = cursor++;
      if (!(index in state)) state[index] = typeof initial === 'function' ? initial() : initial;
      return [state[index], next => { state[index] = typeof next === 'function' ? next(state[index]) : next; }];
    },
    useRef(initial) { const index = cursor++; return state[index] ??= { current: initial }; },
    useCallback(fn, next) {
      const index = cursor++;
      if (changed(index, next)) { state[index] = fn; dependencies[index] = next; }
      return state[index];
    },
    useEffect(fn, next) {
      const index = cursor++;
      if (changed(index, next)) {
        dependencies[index] = next;
        effects.push(() => { cleanups[index]?.(); cleanups[index] = fn(); });
      }
    },
  };
  react.useLayoutEffect = react.useEffect;
  const jsx = (type, props) => ({ type, props });
  const mocks = {
    react,
    'react/jsx-runtime': { jsx, jsxs: jsx, Fragment: 'Fragment' },
    'react-native': { Keyboard: { dismiss() {} }, StyleSheet: { create: value => value },
      useWindowDimensions: () => ({ width: 390, height: 844, scale: 3, fontScale: 1 }),
      ...Object.fromEntries(['View', 'Text', 'TextInput', 'Switch', 'Pressable'].map(name => [name, name])) },
    '@react-native-community/slider': { __esModule: true, default: 'Slider' },
    './ui': { colors: {}, ui: { input: {} }, ...Object.fromEntries(['Button', 'Chips', 'Field', 'Heading', 'Icon', 'Tag'].map(name => [name, name])) },
    './PosterPicker': { PosterPicker: 'PosterPicker', EventCover: 'EventCover' },
    './haptics': { hapticSelection() {} },
    './EventDateTimePicker': { EventDateTimePicker: 'EventDateTimePicker' },
    './eventOrganizers': { presidencies: () => [] },
    './EventNumberControl': { EventNumberControl: 'EventNumberControl' },
  };
  return {
    load(name) {
      const source = readFileSync(new URL(`../src/${name}.tsx`, import.meta.url), 'utf8');
      return this.compile(source);
    },
    compile(source) {
      const code = ts.transpileModule(source, { compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
      const mod = { exports: {} };
      new Function('require', 'module', 'exports', code)(name => {
        assert.ok(name in mocks, `Unexpected dependency: ${name}`);
        return mocks[name];
      }, mod, mod.exports);
      return mod.exports;
    },
    render(component, props) {
      cursor = 0; effects = [];
      const result = component(props);
      effects.forEach(effect => effect());
      return result;
    },
    unmount() { cleanups.forEach(cleanup => cleanup?.()); },
  };
}

function nodes(tree, type) {
  if (Array.isArray(tree)) return tree.flatMap(child => nodes(child, type));
  if (!tree || typeof tree !== 'object') return [];
  return [...(tree.type === type ? [tree] : []), ...nodes(tree.props?.children, type)];
}

test('A fresh event has no required-field errors; only Continue triggers empty-field validation', () => {
  const env = harness();
  const { CreateEvent } = env.load('CreateEvent');
  const props = { personalName: 'Deniz', communityRoles: [], onModeChange() {}, onDirtyChange() {} };
  const render = () => env.render(CreateEvent, props);
  const errors = tree => [...nodes(tree, 'Field'), ...nodes(tree, 'PosterPicker')].filter(node => node.props.error);
  assert.equal(errors(render()).length, 0);
  nodes(render(), 'Button').find(node => node.props.label === 'Devam et').props.onPress();
  assert.equal(errors(render()).length, 3);
  nodes(render(), 'Field').find(node => node.props.label === 'Etkinlik başlığı *').props.onChangeText('Yeni etkinlik');
  assert.equal(errors(render()).length, 2);
  env.unmount();
  const fresh = harness();
  assert.equal(errors(fresh.render(fresh.load('CreateEvent').CreateEvent, props)).length, 0);
});

test('Past dates flag the date picker; elapsed times today flag the time picker', t => {
  t.mock.timers.enable({ apis: ['Date'], now: new Date(2026, 11, 22, 12).getTime() });
  for (const [date, time, errorField] of [
    ['21.12.2026', '18:00', 'date'],
    ['22.12.2026', '11:00', 'time'],
    ['22.12.2026', '13:00', null],
  ]) {
    const env = harness();
    const { CreateEvent } = env.load('CreateEvent');
    const props = { personalName: 'Deniz', communityRoles: [], onModeChange() {}, onDirtyChange() {} };
    const render = () => env.render(CreateEvent, props);
    const advance = () => nodes(render(), 'Button').find(node => node.props.label === 'Devam et').props.onPress();
    nodes(render(), 'PosterPicker')[0].props.onChange('poster');
    nodes(render(), 'Field').find(node => node.props.label === 'Etkinlik başlığı *').props.onChangeText('Yeni etkinlik');
    nodes(render(), 'Field').find(node => node.props.label === 'Açıklama *').props.onChangeText('Etkinlik açıklaması');
    advance();
    nodes(render(), 'EventDateTimePicker').find(node => node.props.kind === 'date').props.onChange(date);
    nodes(render(), 'EventDateTimePicker').find(node => node.props.kind === 'time').props.onChange(time);
    nodes(render(), 'Field').find(node => node.props.label === 'Konum *').props.onChangeText('Bandırma');
    advance();
    const errors = nodes(render(), 'EventDateTimePicker').filter(node => node.props.error);
    assert.deepEqual(errors.map(node => node.props.kind), errorField ? [errorField] : []);
    if (errorField) assert.equal(errors[0].props.error, 'Etkinlik ileri bir tarihte olmalı.');
    else assert.ok(nodes(render(), 'Pressable').some(node => node.props.accessibilityRole === 'radio'));
    env.unmount();
  }
});

test('Dirty tracking covers text and capacity changes, clears when reverted and on unmount', () => {
  const env = harness();
  const { CreateEvent } = env.load('CreateEvent');
  let dirty;
  const props = { personalName: 'Deniz', communityRoles: [], onModeChange() {}, onDirtyChange(value) { dirty = value; } };
  const render = () => env.render(CreateEvent, props);
  render(); assert.equal(dirty, false);
  nodes(render(), 'Field')[0].props.onChangeText('Taslak');
  render(); assert.equal(dirty, true);
  nodes(render(), 'Field')[0].props.onChangeText('');
  render(); assert.equal(dirty, false);
  nodes(render(), 'EventNumberControl')[0].props.onChange(25);
  render(); assert.equal(dirty, true);
  env.unmount(); assert.equal(dirty, false);
});

test('Leaving a dirty event waits for confirmation; cancel preserves it, successful publish bypasses it', () => {
  const env = harness();
  const { useEventExitGuard } = env.compile(readFileSync(new URL('../src/useEventExitGuard.ts', import.meta.url), 'utf8'));
  const render = (active = true) => env.render(useEventExitGuard, active);
  let exits = 0;
  const leave = () => exits++;
  render().requestExit(leave); assert.equal(exits, 1);
  render().setDirty(true);
  render().requestExit(leave); assert.equal(exits, 1);
  assert.equal(typeof render().pendingExit, 'function');
  render().cancelExit(); assert.equal(render().pendingExit, null);
  render().requestExit(leave); assert.equal(exits, 1);
  render().confirmExit(); assert.equal(exits, 2);
  assert.equal(render().pendingExit, null);
  render().setDirty(true);
  render().requestExit(leave, true); assert.equal(exits, 3);
  assert.equal(render().pendingExit, null);
  render(false).requestExit(leave); assert.equal(exits, 4);
});

test('Stepper accepts direct entry and clamps out-of-range values on blur', () => {
  const env = harness();
  const { EventNumberControl } = env.load('EventNumberControl');
  const props = { label: 'Kontenjan', value: 10, minimum: 1, maximum: 100, unit: 'kişi', mode: 'stepper', onChange(value) { props.value = value; } };
  const render = () => env.render(EventNumberControl, props);
  const button = label => nodes(render(), 'Pressable').find(node => node.props.accessibilityLabel === label);
  assert.equal(nodes(render(), 'Slider').length, 0);
  button('Kontenjan artır').props.onPress(); assert.equal(props.value, 11);
  button('Kontenjan azalt').props.onPress(); assert.equal(props.value, 10);
  nodes(render(), 'TextInput')[0].props.onChangeText('30'); assert.equal(props.value, 30);
  nodes(render(), 'TextInput')[0].props.onChangeText('999'); assert.equal(props.value, 30);
  assert.equal(nodes(render(), 'TextInput')[0].props.value, '999');
  nodes(render(), 'TextInput')[0].props.onBlur(); assert.equal(props.value, 100);
  assert.equal(button('Kontenjan artır').props.disabled, true);
  nodes(render(), 'TextInput')[0].props.onChangeText('0'); assert.equal(props.value, 100);
  nodes(render(), 'TextInput')[0].props.onBlur(); assert.equal(props.value, 1);
  assert.equal(button('Kontenjan azalt').props.disabled, true);
});
