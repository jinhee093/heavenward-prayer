import { NextResponse } from 'next/server';
import { supabaseServer, isConfigured } from '@/lib/supabase';
export async function GET(request:Request){const url=new URL(request.url);const code=url.searchParams.get('code');if(code&&isConfigured()){const client=await supabaseServer();const {error}=await client.auth.exchangeCodeForSession(code);if(!error)return NextResponse.redirect(new URL('/church',url.origin));}return NextResponse.redirect(new URL('/login?error=login',url.origin));}
