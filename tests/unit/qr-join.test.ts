import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validQrToken,validNickname,validChurchSlug,makeQrJoinUrl } from '../../src/lib/qr-join.ts';
const token='a'.repeat(32);
test('QR 링크는 교회 slug와 초대 토큰만 포함한다',()=>{const url=new URL(makeQrJoinUrl('https://church.example','church-a',token));assert.equal(url.pathname,'/join/church-a');assert.equal(url.searchParams.get('code'),token);assert.equal(url.searchParams.size,1);});
test('잘못된 토큰과 경로는 거부한다',()=>{assert.equal(validQrToken('wrong'),false);assert.equal(validChurchSlug('../church'),false);assert.throws(()=>makeQrJoinUrl('https://church.example','../church',token));});
test('운영 외부 접속 주소는 HTTPS만 허용한다',()=>{assert.throws(()=>makeQrJoinUrl('http://church.example','church-a',token));assert.equal(new URL(makeQrJoinUrl('http://localhost:3000','church-a',token)).hostname,'localhost');});
test('닉네임은 1~40자이고 이메일과 비밀번호를 요구하지 않는다',()=>{assert.equal(validNickname(''),false);assert.equal(validNickname('   '),false);assert.equal(validNickname('새벽기도'),true);assert.equal(validNickname('a'.repeat(41)),false);});
