'use server';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import { supabaseServer } from '@/lib/supabase';
import sharp from 'sharp';
import { randomBytes,createHash } from 'node:crypto';
import QRCode from 'qrcode';
import { makeQrJoinUrl } from '@/lib/qr-join';

function field(form:FormData,key:string){const value=form.get(key);return typeof value==='string'?value.trim():'';}
function safeSlug(value:string){if(!/^[a-z0-9-]+$/.test(value))throw new Error('교회 정보가 올바르지 않습니다.');return value;}
async function context(form:FormData,admin=false){const slug=safeSlug(field(form,'slug'));const client=await supabaseServer();const {data:u}=await client.auth.getUser();if(!u.user)redirect('/login');const {data:c}=await client.from('churches').select('id,slug').eq('slug',slug).maybeSingle();if(!c)redirect('/church');const {data:m}=await client.from('church_members').select('id,role,status').eq('church_id',c.id).eq('user_id',u.user.id).eq('status','approved').maybeSingle();if(!m||(admin&&m.role!=='church_admin'))throw new Error('접근 권한이 없습니다.');return {client,slug,churchId:String(c.id),memberId:String(m.id)};}
function refresh(slug:string){revalidatePath(`/church/${slug}`);}
export async function joinChurch(form:FormData){const client=await supabaseServer();const {data:u}=await client.auth.getUser();if(!u.user)redirect('/login');const {error}=await client.rpc('request_join',{invite_code:field(form,'invite'),chosen_name:field(form,'nickname')});redirect(error?'/church?message=invite-error':'/church?message=requested');}
export async function completeMission(form:FormData){const {client,slug}=await context(form);const {error}=await client.rpc('complete_mission',{mid:field(form,'missionId'),pid:field(form,'participantId')});if(error)throw new Error('미션 참여가 거부되었습니다. 기간과 권한을 확인해 주세요.');refresh(slug);}
export async function approveMember(form:FormData){const {client,slug,churchId}=await context(form,true);const {error}=await client.rpc('approve_member',{cid:churchId,mid:field(form,'memberId')});if(error)throw new Error('회원 승인 실패');refresh(slug);}
export async function groupAdd(form:FormData){const {client,slug,churchId}=await context(form,true);const {error}=await client.from('groups').insert({church_id:churchId,kind:'팀',name:field(form,'name')});if(error)throw new Error('그룹 추가 실패');refresh(slug);}
export async function groupAssign(form:FormData){const {client,slug,churchId}=await context(form,true);const {error}=await client.rpc('assign_competition_team',{cid:churchId,gid:field(form,'groupId')||null,pid:field(form,'participantId')});if(error)throw new Error('그룹 소속 추가 실패');refresh(slug);}
export async function addCampaign(form:FormData){const {client,slug,churchId}=await context(form,true);const start=field(form,'start');const end=field(form,'end');if(!start||!end||start>=end)throw new Error('날짜를 확인하세요.');const {error}=await client.from('campaigns').insert({church_id:churchId,name:field(form,'name'),kind:field(form,'kind')==='annual'?'annual':'special',start_at:`${start}T00:00:00+09:00`,end_at:`${end}T00:00:00+09:00`});if(error)throw new Error('행사 생성 실패');refresh(slug);}
export async function startCampaign(form:FormData){const {client,slug,churchId}=await context(form,true);const {error}=await client.rpc('start_campaign',{cid:churchId,camp:field(form,'campaignId')});if(error)throw new Error('행사 시작 실패');refresh(slug);}
export async function endCampaign(form:FormData){const {client,slug,churchId}=await context(form,true);const {error}=await client.from('campaigns').update({status:'ended'}).eq('church_id',churchId).eq('id',field(form,'campaignId')).eq('status','active');if(error)throw new Error('행사 종료 실패');refresh(slug);}
export async function addMission(form:FormData){const {client,slug,churchId}=await context(form,true);const kind=field(form,'kind');if(!['attendance','prayer'].includes(kind))throw new Error('기본 인증 미션은 자동으로 등록됩니다.');const points=Number(field(form,'points'));if(!Number.isInteger(points)||points<0||points>1000)throw new Error('배점을 확인하세요.');const {error}=await client.from('mission_definitions').insert({church_id:churchId,campaign_id:field(form,'campaignId'),title:field(form,'title'),description:field(form,'description'),kind,points,repeat_period:field(form,'repeat'),approval_required:form.has('approval')});if(error)throw new Error('미션 생성 실패');refresh(slug);}
export async function decideMission(form:FormData){const {client,slug}=await context(form,true);const status=field(form,'status');if(status!=='completed'&&status!=='rejected'&&status!=='cancelled')throw new Error('상태 오류');const {error}=await client.rpc('decide_completion',{completion:field(form,'completionId'),new_status:status,reason:field(form,'reason')});if(error)throw new Error('승인 또는 정정 실패');refresh(slug);}
export async function addChild(form:FormData){const {client,slug,churchId}=await context(form,true);const {error}=await client.rpc('add_approved_child',{cid:churchId,guardian:field(form,'guardianId'),child_alias:field(form,'alias')});if(error)throw new Error('Child registration failed');refresh(slug);}
export async function createEntry(form:FormData){const {client,slug,churchId,memberId}=await context(form);const body=field(form,'body');const title=field(form,'title')||'나의 기도';const visibility=field(form,'visibility');if(!body||body.length>5000||!['private','church','groups'].includes(visibility))throw new Error('기도 내용 또는 공개 범위를 확인하세요.');const files=form.getAll('photos').filter((v):v is File=>v instanceof File&&v.size>0);if(files.length>3)throw new Error('사진은 최대 3장입니다.');const normalized=await Promise.all(files.map(async f=>{if(f.size>5242880||!['image/jpeg','image/png','image/webp'].includes(f.type))throw new Error('사진 형식 또는 크기 오류');return sharp(Buffer.from(await f.arrayBuffer()),{limitInputPixels:20000000}).rotate().resize(1280,1280,{fit:'inside',withoutEnlargement:true}).jpeg({quality:82}).toBuffer();}));
 const groupIds=form.getAll('groupIds').filter((g):g is string=>typeof g==='string');if(visibility==='groups'&&!groupIds.length)throw new Error('그룹을 선택하세요.');const date=new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());const {data:entry,error}=await client.from('prayer_entries').insert({church_id:churchId,author_member_id:memberId,title,body,recorded_date:date,visibility:'private'}).select('id').single();if(error||!entry)throw new Error('일지 저장에 실패했습니다.');const uploaded:string[]=[];
 try{if(visibility==='groups'){const result=await client.from('entry_groups').insert(groupIds.map(groupId=>({church_id:churchId,entry_id:entry.id,group_id:groupId})));if(result.error)throw new Error('그룹 설정 실패');}for(const bytes of normalized){const key=`${churchId}/${entry.id}/${crypto.randomUUID()}.jpg`;const media=await client.from('entry_media').insert({church_id:churchId,entry_id:entry.id,object_key:key,mime:'image/jpeg',bytes:bytes.length});if(media.error)throw new Error('사진 등록 실패');const store=await client.storage.from('prayer-media').upload(key,bytes,{contentType:'image/jpeg',upsert:false});if(store.error)throw new Error('사진 저장 실패');uploaded.push(key);}const publish=await client.from('prayer_entries').update({visibility}).eq('id',entry.id);if(publish.error)throw new Error('공개 범위 적용 실패');}catch{if(uploaded.length)await client.storage.from('prayer-media').remove(uploaded);await client.from('prayer_entries').delete().eq('id',entry.id);throw new Error('일지 또는 사진 저장에 실패했습니다.');}
 const {error:scoreError}=await client.rpc('complete_journal_mission',{entry_id:entry.id});
 refresh(slug);
 if(scoreError)redirect('/church/'+slug+'?journal=score-error#journal');
}
export async function editEntry(form:FormData){const {client,slug,churchId,memberId}=await context(form);const visibility=field(form,'visibility');if(visibility!=='private'&&visibility!=='church')throw new Error('그룹 공유는 신규 일지에서 선택하세요.');const {error}=await client.from('prayer_entries').update({title:field(form,'title')||'나의 기도',body:field(form,'body'),visibility,updated_at:new Date().toISOString()}).eq('church_id',churchId).eq('author_member_id',memberId).eq('id',field(form,'entryId'));if(error)throw new Error('일지 수정 실패');refresh(slug);}
export async function deleteEntry(form:FormData){const {client,slug,churchId,memberId}=await context(form);const id=field(form,'entryId');const {data:entry}=await client.from('prayer_entries').select('id').eq('id',id).eq('author_member_id',memberId).eq('church_id',churchId).maybeSingle();if(!entry)throw new Error('권한 없음');const {data:media}=await client.from('entry_media').select('object_key').eq('entry_id',id);const keys=(media??[]).map(m=>String(m.object_key));if(keys.length){const {error}=await client.storage.from('prayer-media').remove(keys);if(error)throw new Error('사진 삭제 실패');}const {error}=await client.from('prayer_entries').delete().eq('id',id).eq('author_member_id',memberId);if(error)throw new Error('일지 삭제 실패');refresh(slug);}
export async function commentEntry(form:FormData){const {client,slug,churchId,memberId}=await context(form);const {error}=await client.from('comments').insert({church_id:churchId,entry_id:field(form,'entryId'),author_member_id:memberId,body:field(form,'body')});if(error)throw new Error('댓글 작성 실패');refresh(slug);}
export async function toggleReaction(form:FormData){const {client,slug,churchId,memberId}=await context(form);const entryId=field(form,'entryId');const {data:reaction}=await client.from('reactions').select('entry_id').eq('entry_id',entryId).eq('actor_member_id',memberId).maybeSingle();const result=reaction?await client.from('reactions').delete().eq('entry_id',entryId).eq('actor_member_id',memberId):await client.from('reactions').upsert({church_id:churchId,entry_id:entryId,actor_member_id:memberId},{onConflict:'entry_id,actor_member_id',ignoreDuplicates:true});if(result.error)throw new Error('공감 처리 실패');refresh(slug);}
export async function reportEntry(form:FormData){const {client,slug,churchId,memberId}=await context(form);const {error}=await client.from('reports').insert({church_id:churchId,entry_id:field(form,'entryId'),reporter_member_id:memberId,reason:field(form,'reason')||'게시글 검토 요청'});if(error)throw new Error('신고 실패');refresh(slug);}
export async function resolveReport(form:FormData){const {client,slug,churchId}=await context(form,true);const {error}=await client.from('reports').update({status:'resolved'}).eq('church_id',churchId).eq('id',field(form,'reportId'));if(error)throw new Error('신고 처리 실패');refresh(slug);}
export async function configureChannel(form:FormData){const {client,slug,churchId}=await context(form,true);const handle=field(form,'handle');if(!/^@[\p{L}\p{N}_.-]{3,50}$/u.test(handle))throw new Error('채널 핸들을 확인하세요.');const {error}=await client.from('church_sermon_channels').upsert({church_id:churchId,handle,channel_id:null,enabled:true});if(error)throw new Error('채널 설정 실패');refresh(slug);}
export type InviteState={code:string;message:string;url:string;qr:string};
export async function generateInvite(previous:InviteState,form:FormData):Promise<InviteState>{void previous;const {client,churchId,slug}=await context(form,true);const uses=Number(field(form,'uses'));const empty={code:'',url:'',qr:''};if(!Number.isInteger(uses)||uses<1||uses>5000)return {...empty,message:'사용 횟수를 확인하세요.'};const days=Number(field(form,'days'));if(!Number.isInteger(days)||days<1||days>365)return {...empty,message:'유효 기간을 확인하세요.'};const code=randomBytes(16).toString('hex');const hash=createHash('sha256').update(code).digest('hex');try{const url=makeQrJoinUrl(process.env.NEXT_PUBLIC_APP_URL??'http://localhost:3000',slug,code);const qr=await QRCode.toDataURL(url,{width:320,margin:3,errorCorrectionLevel:'M'});const {error}=await client.from('church_invites').insert({church_id:churchId,code_hash:hash,join_mode:'qr',expires_at:new Date(Date.now()+days*86400000).toISOString(),remaining_uses:uses});return error?{...empty,message:'QR 초대 생성 실패'}:{code,url,qr,message:`QR 초대를 발급했습니다. ${days}일 동안 유효합니다.`};}catch{return {...empty,message:'앱 접속 주소 또는 QR 생성 설정을 확인하세요.'};}}
export async function updateProfile(form:FormData){const {client,slug,churchId}=await context(form);const {error}=await client.rpc('set_my_ranking_visibility',{cid:churchId,opt_in:form.has('ranking')});if(error)throw new Error('프로필 수정 실패');refresh(slug);}
export async function markNotification(form:FormData){const {client,slug}=await context(form);const {error}=await client.rpc('mark_notification_read',{nid:field(form,'notificationId')});if(error)throw new Error('알림 처리 실패');refresh(slug);}

export type Quiz = { id: number; reference: string; summary: string; question: string; choices: string[]; extra: {question:string;choices:string[]}[] };
export type VerificationState = { ok: boolean; message: string };

export async function answerScripture(_previous: VerificationState, form: FormData): Promise<VerificationState> {
  const {client,slug}=await context(form);
  const choices = [0,1,2].map(index=>field(form,'choice'+index));
  if(choices.some(choice=>!/^[0-2]$/.test(choice))) return {ok:false,message:'세 문제에 모두 답해 주세요.'};
  const {data,error}=await client.rpc('complete_scripture_quiz_set',{
    mid:field(form,'missionId'),pid:field(form,'participantId'),quiz_id:Number(field(form,'quizId')),answers:choices.map(Number),
  });
  if(error) return {ok:false,message:'말씀 미션을 기록하지 못했습니다. 참가자와 행사 기간을 확인해 주세요.'};
  if(!data?.correct) return {ok:false,message:'다시 말씀을 읽고 세 문제의 정답을 확인해 주세요.'};
  refresh(slug);
  return {ok:true,message:data.alreadyRecorded?'이미 인증된 미션입니다.':`정답입니다! +${data.points}점`};
}

export async function confirmOnlineWorship(_previous: VerificationState, form: FormData): Promise<VerificationState> {
  const {client,slug}=await context(form);
  const {data,error}=await client.rpc('complete_online_worship',{mid:field(form,'missionId'),pid:field(form,'participantId')});
  if(error) return {ok:false,message:'예배 참여를 기록하지 못했습니다. 참가자와 행사 기간을 확인해 주세요.'};
  refresh(slug);
  if(data.otherMode) return {ok:false,message:'오늘은 이미 현장 예배로 인증했습니다.'};
  return {ok:true,message:data.alreadyRecorded?'이미 인증된 온라인 예배입니다.':`온라인 예배 참여 완료! +${data.points}점`};
}

export async function createWorshipQr(_previous: InviteState, form: FormData): Promise<InviteState> {
  const {client,slug,churchId}=await context(form,true);
  const fail=(message:string):InviteState=>({code:'',message,url:'',qr:''});
  const time=(value:string)=>/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)?Date.parse(value+'+09:00'):NaN;
  const start=time(field(form,'beginsAt'));
  const end=time(field(form,'endsAt'));
  if(!Number.isFinite(start)||!Number.isFinite(end)||end<=start||end<=Date.now()||end-start>86_400_000)
    return fail('이미 끝났거나 유효하지 않은 시간입니다. 최대 24시간 동안 열 수 있습니다.');
  const publicUrl=process.env.NEXT_PUBLIC_APP_URL;
  if(!publicUrl) return fail('운영 앱 주소 설정이 필요합니다.');
  const code=randomBytes(32).toString('hex');
  const url=new URL('/church/'+slug+'/attendance',publicUrl);
  if(url.protocol!=='https:') return fail('운영 앱에 HTTPS 주소가 필요합니다.');
  url.hash=code;
  const qr=await QRCode.toDataURL(url.toString(),{width:360,margin:3,errorCorrectionLevel:'M'});
  const {error}=await client.from('worship_qr_sessions').insert({
    church_id:churchId,mission_id:field(form,'missionId'),token_hash:createHash('sha256').update(code).digest('hex'),
    begins_at:new Date(start).toISOString(),ends_at:new Date(end).toISOString(),
  });
  if(error) return fail('QR을 생성하지 못했습니다. 인증 시간을 행사 기간 안으로 지정해 주세요.');
  return {code:'',message:'현장 예배 인증 QR을 생성했습니다. 지정한 한국 시간에만 사용할 수 있습니다.',url:url.toString(),qr};
}

export async function redeemWorshipQr(slug:string,token:string):Promise<VerificationState> {
  if(!/^[a-z0-9-]+$/.test(slug)||!/^[0-9a-f]{64}$/.test(token)) return {ok:false,message:'올바른 예배당 QR을 스캔해 주세요.'};
  const client=await supabaseServer();
  const {data:user}=await client.auth.getUser();
  if(!user.user) return {ok:false,message:'기존 참여 기록이 있는 브라우저로 QR을 여세요. 아직 참여하지 않았다면 교회의 가입 QR을 먼저 스캔해 주세요.'};
  const {data,error}=await client.rpc('scan_worship_qr',{church_slug:slug,token});
  if(error) return {ok:false,message:'인증할 수 없습니다. 예배 QR의 유효 시간과 교회 참여 상태를 확인해 주세요.'};
  refresh(slug);
  if(data.otherMode) return {ok:false,message:'오늘은 이미 온라인 예배로 인증했습니다.'};
  return {ok:true,message:data.alreadyRecorded?'이미 인증된 현장 예배입니다.':`현장 예배 참여 완료! 내 기록에 +${data.points}점이 반영됐습니다.`};
}

export async function createManagedChurch(_previous: VerificationState, form: FormData): Promise<VerificationState> {
  const {client,churchId}=await context(form,true);
  const name=field(form,'churchName');
  const slug=field(form,'churchSlug');
  if(!name||name.length>80||!/^[a-z0-9][a-z0-9-]{0,62}$/.test(slug)) return {ok:false,message:'교회 이름과 주소를 확인해 주세요.'};
  const {error}=await client.rpc('create_church_as_admin',{source_church:churchId,new_name:name,new_slug:slug});
  if(error)return {ok:false,message:error.code==='23505'?'이미 사용 중인 교회 주소입니다.':'교회를 만들지 못했습니다.'};
  revalidatePath('/church');
  redirect('/church/'+slug+'#admin');
}
