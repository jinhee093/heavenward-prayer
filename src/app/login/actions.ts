'use server';
import { redirect } from 'next/navigation';
import { isConfigured, supabaseServer } from '@/lib/supabase';

function field(form:FormData,key:string){const value=form.get(key);return typeof value==='string'?value.trim():'';}
export async function signIn(form:FormData){if(!isConfigured())redirect('/login?error=configuration');const client=await supabaseServer();const {error}=await client.auth.signInWithPassword({email:field(form,'email'),password:field(form,'password')});if(error)redirect('/login?error=login');redirect('/church');}
export async function signUp(form:FormData){if(!isConfigured())redirect('/login?error=configuration');const client=await supabaseServer();const password=field(form,'password');if(password.length<8)redirect('/login?error=password');const {data,error}=await client.auth.signUp({email:field(form,'email'),password,options:{emailRedirectTo:`${process.env.NEXT_PUBLIC_APP_URL??'http://localhost:3000'}/auth/callback`}});if(error)redirect('/login?error=signup');if(data.session)redirect('/church');redirect('/login?notice=email');}
export async function signOut(){if(isConfigured()){const client=await supabaseServer();await client.auth.signOut();}redirect('/login');}

export async function signInWithGoogle() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL;
  if (!isConfigured() || !appUrl) redirect('/login?error=configuration');
  const client = await supabaseServer();
  const { data, error } = await client.auth.signInWithOAuth({
    provider: 'google',
    options: {
      redirectTo: new URL('/auth/callback', appUrl).toString(),
      queryParams: { prompt: 'select_account' },
    },
  });
  if (error || !data.url) redirect('/login?error=google');
  redirect(data.url);
}
