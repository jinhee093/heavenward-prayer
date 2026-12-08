import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

export function isConfigured():boolean {return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL&&process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY);}
export async function supabaseServer(){
 const url=process.env.NEXT_PUBLIC_SUPABASE_URL;const key=process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
 if(!url||!key)throw new Error('Supabase 환경변수 설정이 필요합니다.');
 const jar=await cookies();
 return createServerClient(url,key,{cookies:{getAll(){return jar.getAll();},setAll(items){try{items.forEach(({name,value,options})=>jar.set(name,value,options));}catch{/* 서버 컴포넌트에서는 쿠키 변경을 수행하지 않는다. */}}}});
}
