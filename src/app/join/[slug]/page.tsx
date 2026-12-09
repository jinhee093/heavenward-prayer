import type { Metadata } from 'next';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { supabaseServer,isConfigured } from '@/lib/supabase';
import { validChurchSlug,validQrToken } from '@/lib/qr-join';
import { quickJoin } from './actions';
export const metadata:Metadata={title:'하늘빛 · 바로 참여하기',robots:{index:false,follow:false},referrer:'no-referrer'};
const inviteInfo=z.object({churchName:z.string()});
export default async function JoinPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{code?:string;error?:string}>}){
 const {slug}=await params;const {code='',error}=await searchParams;
 const configured=isConfigured();let info:z.infer<typeof inviteInfo>|null=null;
 if(configured&&validChurchSlug(slug)){const client=await supabaseServer();const {data:user}=await client.auth.getUser();if(user.user){const {data:church}=await client.from('churches').select('id').eq('slug',slug).maybeSingle();if(church){const {data:member}=await client.from('church_members').select('id').eq('church_id',church.id).eq('user_id',user.user.id).eq('status','approved').maybeSingle();if(member)redirect(`/church/${slug}`);}}if(validQrToken(code)){const response=await client.rpc('qr_join_info',{church_slug:slug,invite_code:code});const parsed=inviteInfo.safeParse(response.data);if(parsed.success)info=parsed.data;}}
 return <main className="card auth"><div className="brand"><span className="brand-icon">✝</span><div>하늘빛<small>PRAYER JOURNEY</small></div></div><h1>함께 기도해요!</h1><p className="muted">{info?.churchName??'QR 초대'} · 닉네임으로 익명 참여하세요. 팀은 관리자가 배정합니다.</p>{!info?<div className="notice">{configured?'QR 초대가 유효하지 않거나 만료되었습니다. 교회 관리자에게 새 QR을 요청해 주세요.':'실제 QR 참여는 운영 DB 연결 후 이용할 수 있습니다.'}</div>:<form action={quickJoin}><input type="hidden" name="slug" value={slug}/><input type="hidden" name="code" value={code}/><div className="field"><label htmlFor="nickname">닉네임</label><input id="nickname" name="nickname" placeholder="사용할 닉네임을 입력하세요" required maxLength={40} autoComplete="nickname"/></div>{error&&<div className="notice" role="alert">{error==='session'?'참여 세션 생성에 실패했습니다. 관리자에게 문의해 주세요.':'입력 정보 또는 QR 유효 여부를 다시 확인해 주세요.'}</div>}<button className="button" style={{width:'100%'}}>바로 참여하기</button><p className="muted" style={{fontSize:13}}>이 기기에서 참여 기록을 이어갑니다. 브라우저 데이터를 삭제하거나 기기를 바꾸면 같은 참여 기록에 접근하기 어려울 수 있습니다. 개인 랭킹은 내 정보에서 공개 여부를 선택할 수 있습니다.</p></form>}<p><a href="/church">이전에 참여한 교회</a> · <a href="/login">관리자 로그인</a></p></main>;
}
