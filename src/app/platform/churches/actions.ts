'use server';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase';
function value(form:FormData,name:string){const item=form.get(name);return typeof item==='string'?item.trim():'';}
export async function createChurch(form:FormData){const client=await supabaseServer();const result=await client.rpc('create_church_with_owner',{new_slug:value(form,'slug'),new_name:value(form,'name'),owner_email:value(form,'email'),owner_nickname:value(form,'nickname')});if(result.error)throw new Error('교회 개설 실패. 운영자 권한 및 사전 가입된 관리자 이메일을 확인하세요.');revalidatePath('/platform/churches');}
