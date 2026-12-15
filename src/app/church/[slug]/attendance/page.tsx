import type { Metadata } from 'next';
import ScanResult from './ScanResult';

export const metadata:Metadata={title:'하늘빛 · 현장 예배 인증',robots:{index:false,follow:false},referrer:'no-referrer'};

export default async function AttendancePage({params}:{params:Promise<{slug:string}>}) {
  const {slug}=await params;
  return <ScanResult slug={slug}/>;
}
