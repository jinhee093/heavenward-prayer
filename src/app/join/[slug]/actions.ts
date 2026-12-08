'use server';
import { redirect } from 'next/navigation';
import { supabaseServer,isConfigured } from '@/lib/supabase';
import { validQrToken,validChurchSlug,validNickname } from '@/lib/qr-join';
const value=(form:FormData,name:string)=>{const data=form.get(name);return typeof data==='string'?data.trim():'';};
export async function quickJoin(form:FormData){
 const slug=value(form,'slug');const code=value(form,'code');const nickname=value(form,'nickname');
 if(!validChurchSlug(slug)||!validQrToken(code))redirect('/login?error=configuration');
 const fail=(error:string)=>`/join/${encodeURIComponent(slug)}?code=${encodeURIComponent(code)}&error=${encodeURIComponent(error)}`;
 if(!isConfigured()||!validNickname(nickname))redirect(fail('input'));
 const client=await supabaseServer();const {data:info}=await client.rpc('qr_join_info',{church_slug:slug,invite_code:code});if(!info)redirect(fail('invite'));
 const {data:user}=await client.auth.getUser();
 if(!user.user){const {error}=await client.auth.signInAnonymously();if(error)redirect(fail('session'));}
 const {error}=await client.rpc('join_with_qr',{church_slug:slug,invite_code:code,chosen_name:nickname,shepherd_id:value(form,'shepherd')||null,missionary_id:value(form,'missionary')||null});
 if(error)redirect(fail('join'));redirect(`/church/${slug}`);
}
