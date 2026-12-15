import type { Metadata, Viewport } from 'next';
import './globals.css';
export const metadata:Metadata={title:'하늘빛 | 기도와 말씀의 여정',description:'함께 기도하고 말씀으로 걸어가는 교회 공동체',robots:{index:false,follow:false}};
export const viewport:Viewport={width:'device-width',initialScale:1,viewportFit:'cover',themeColor:'#08645e'};
export default function RootLayout({children}:{children:React.ReactNode}){return <html lang="ko"><body>{children}</body></html>}
