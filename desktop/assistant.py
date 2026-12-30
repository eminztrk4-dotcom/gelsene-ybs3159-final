"""Gelsene masaüstü istemcisi. Python 3.10+, yalnızca standart kütüphane."""
import json, math, os, queue, re, threading, unicodedata
from collections import Counter
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError
import tkinter as tk
from tkinter import messagebox
from tkinter.scrolledtext import ScrolledText

BASE = Path(__file__).resolve().parent

def terms(text):
    plain = unicodedata.normalize('NFKD', text.lower().replace('ı','i'))
    words = re.findall('[a-z0-9]+', ''.join(c for c in plain if not unicodedata.combining(c)))
    return Counter(w[:5] for w in words if len(w)>2)

def search(query, records):
    unique = {}
    for row in records:
        unique.setdefault(row['title'], row)
    docs = [(row, terms(row['title']+' '+row['category'])) for row in unique.values()]
    df = Counter(w for _,doc in docs for w in doc)
    def vector(tokens):
        weights = {w:n*(1+math.log((1+len(docs))/(1+df[w]))) for w,n in tokens.items()}
        length = math.sqrt(sum(x*x for x in weights.values())) or 1
        return {w:x/length for w,x in weights.items()}
    q = vector(terms(query))
    ranked = []
    for row,tokens in docs:
        score = sum(q.get(w,0)*v for w,v in vector(tokens).items())
        if score>0:
            ranked.append((score,row))
    return [r for _,r in sorted(ranked,key=lambda pair:-pair[0])[:3]]

def config():
    env = BASE.parent/'mobile/frontend/.env'
    values = {}
    if env.exists():
        for line in env.read_text('utf-8-sig').splitlines():
            k,_,v = line.partition('=')
            values[k.strip()] = v.strip().strip(chr(34)).strip(chr(39))
    def get(k):
        return os.getenv(k,values.get(k,''))
    host = get('EXPO_PUBLIC_SUPABASE_URL').rstrip('/')
    key = get('EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY')
    if not re.fullmatch(r'https://[a-z0-9-]+\.supabase\.co',host) or not key.startswith('sb_publishable_'):
        raise ValueError('Test projesini mobile/frontend/.env dosyasında tanımlayın.')
    return host,key

def request(path,body,token=None):
    host,key = config()
    headers = {'apikey':key,'Content-Type':'application/json'}
    if token:
        headers['Authorization']='Bearer '+token
    req = Request(host+path,json.dumps(body,ensure_ascii=False).encode(),headers)
    with urlopen(req,timeout=35) as response:
        return json.load(response)

def ask(email,password,question):
    session = request('/auth/v1/token?grant_type=password',{'email':email,'password':password})
    token = session['access_token']
    try:
        data = request('/functions/v1/gelsene-assistant',{'messages':[{'role':'user','text':question}]},token)
        return data['reply']
    finally:
        try:
            request('/auth/v1/logout?scope=local',{},token)
        except (OSError,ValueError):
            pass

def app():
    root=tk.Tk()
    root.title('Gelsene • Masaüstü asistanı')
    root.geometry('860x620')
    root.minsize(720,560)
    bg='#faf8f5'
    ink='#202635'
    accent='#bf401b'
    root.configure(bg=bg)
    root.option_add('*Font','{Segoe UI} 11')
    def label(parent,text,size=11,color=ink,bold=False):
        obj=tk.Label(parent,text=text,font=('Segoe UI',size,'bold' if bold else 'normal'),bg=bg,fg=color,anchor='w')
        obj.pack(fill='x',pady=3)
        return obj
    def row():
        f=tk.Frame(root,bg=bg)
        f.pack(fill='x',padx=32,pady=6)
        return f
    def button(parent,text,command,primary=False):
        btn=tk.Button(parent,text=text,command=command,relief='flat',borderwidth=0,padx=14,pady=7,
                      bg=accent if primary else '#ebe6e0',fg='white' if primary else ink,cursor='hand2')
        btn.pack(side='left',padx=(0,8))
        return btn
    header=row()
    label(header,'gelsene',24,accent,True)
    label(header,'Bandırma’da ne yapmak istersin?',18,ink,True)
    mode=tk.StringVar(value='Yerel arama')
    options=row()
    note=label(row(),'',10,'#535965')
    login=row()
    email=tk.Entry(login,width=33)
    password=tk.Entry(login,show='•',width=22)
    for title,field in [('Test e-postası',email),('Parola',password)]:
        tk.Label(login,text=title,bg=bg,fg=ink).pack(side='left')
        field.pack(side='left',padx=8,ipady=4)
    queryrow=row()
    query=tk.Entry(queryrow,relief='solid',bd=1)
    query.pack(side='left',fill='x',expand=True,ipady=8,padx=(0,12))
    samples=row()
    box=ScrolledText(root,wrap='word',relief='flat',bg='white',fg=ink,padx=18,pady=14,spacing3=5)
    box.pack(expand=True,fill='both',padx=32,pady=(6,26))
    box.tag_config('heading',font=('Segoe UI',13,'bold'),foreground=accent)
    def show(title,body):
        box.configure(state='normal')
        box.delete('1.0','end')
        box.insert('end',title+'\n','heading')
        box.insert('end',body)
        box.configure(state='disabled')
    out=queue.Queue()
    def complete():
        try:
            title,body=out.get_nowait()
        except queue.Empty:
            root.after(100,complete)
            return
        show(title,body)
        for w in [go,*options.winfo_children()]:
            w.configure(state='normal')
    def online(user,pw,q):
        try:
            out.put(('Gelsene Asistanı',ask(user,pw,q)))
        except HTTPError as e:
            out.put(('Yanıt alınamadı',{400:'Test hesabını ve mesaj uzunluğunu kontrol edin.',401:'Test oturumu doğrulanamadı.',429:'Kullanım sınırına ulaşıldı.'}.get(e.code,'Supabase işlevini ve sunucu ayarlarını kontrol edin.')))
        except (OSError,ValueError,KeyError):
            out.put(('Bağlantı kurulamadı','Test projesini, internet bağlantısını ve işlev yapılandırmasını kontrol edin.'))
    def submit():
        if go['state']=='disabled':return
        q=query.get().strip()
        if not 1<=len(q)<=1500:
            return show('Mesajını kontrol et','1–1.500 karakter arasında bir soru yaz.')
        if mode.get()=='Yerel arama':
            try:
                data=json.loads((BASE/'catalog.json').read_text('utf8'))
            except (OSError,ValueError):
                return show('Katalog bulunamadı','Proje kökünde node desktop/export.mjs komutunu çalıştırın.')
            hits=search(q,data)
            return show('CRM • Sentetik ilanlar','\n\n'.join(f"{r['title']}   ·   {r['category']}\n{r['owner']}   /   {r['id']}   /   Kayıt tarihi {r['createdAt']}" for r in hits) or 'Eşleşme yok. Kahve, müzik veya fotoğraf deneyin.')
        user,pw=email.get().strip(),password.get()
        if not user or not pw:return show('Demo oturumu','Yalnızca sentetik test hesabınızı girin.')
        try:config()
        except ValueError as e:return show('Yapılandırma gerekli',str(e))
        password.delete(0,'end')
        for w in [go,*options.winfo_children()]:w.configure(state='disabled')
        show('Gelsene Asistanı','Yanıt bekleniyor…')
        threading.Thread(target=online,args=(user,pw,q),daemon=True).start()
        root.after(100,complete)
    def fill(value):
        query.delete(0,'end')
        query.insert(0,value)
    def toggle():
        local=mode.get()=='Yerel arama'
        if local:
            login.pack_forget()
            password.delete(0,'end')
        else:login.pack(before=queryrow,fill='x',padx=32,pady=5)
        note.config(text='CRM kataloğundaki sentetik ilanlar aranır. İnternet gerekmez.' if local else 'Test hesabıyla giriş yapılır. Yalnızca sorunuz Supabase üzerinden Gemini’ye iletilir.')
        go.configure(text='Ara' if local else 'Gönder')
        for w in samples.winfo_children():w.destroy()
        choices=['Kahve indirimi','Müzik','Fotoğraf yürüyüşü'] if local else ['Bandırma’da yarın yağmur var mı?','Bir etkinlik planı öner.']
        for s in choices:button(samples,s,lambda x=s:fill(x))
        fill(choices[0])
        if local:submit()
        else:show('Gelsene Asistanı','Mobil uygulamayla aynı asistanı kullanır. Her soru ayrı bir oturumda gönderilir.')
    for name in ['Yerel arama','Gemini ile sor']:
        tk.Radiobutton(options,text=name,variable=mode,value=name,command=toggle,bg=bg,fg=ink,activebackground=bg,selectcolor='white').pack(side='left',padx=(0,22))
    go=button(queryrow,'Ara',submit,True)
    query.bind('<Return>',lambda event:submit())
    toggle()
    return root

if __name__=='__main__':
    app().mainloop()
