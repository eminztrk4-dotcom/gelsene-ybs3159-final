import { listings } from '../crm/data.ts';
import { writeFileSync } from 'node:fs';
const rows = listings.filter(x => x.status === 'published')
  .map(({id,title,category,owner,createdAt})=>({id,title,category,owner,createdAt}))
  .sort((a,b)=>b.createdAt.localeCompare(a.createdAt));
writeFileSync(new URL('catalog.json',import.meta.url),JSON.stringify(rows,null,2)+'\n');
console.log(rows.length,'sentetik ilan aktarıldı.');
