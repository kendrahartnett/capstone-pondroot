import Link from 'next/link';
import type {ComponentPropsWithRef,ReactNode} from 'react';
import './animated-cta.css';

function Arrow({className}:{className:string}){return <svg className={className} viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M16.1716 10.9999 10.8076 5.63589 12.2218 4.22168 20 11.9999 12.2218 19.778 10.8076 18.3638 16.1716 12.9999H4V10.9999h12.1716Z"/></svg>}
function CtaContents({children}:{children:ReactNode}){return <><Arrow className="arr-2"/><span className="text">{children}</span><span className="circle" aria-hidden="true"/><Arrow className="arr-1"/></>}

export function AnimatedLink({href,children,target,rel}:{href:string;children:ReactNode;target?:string;rel?:string}){
 return <Link className="animated-button" href={href} target={target} rel={rel}><CtaContents>{children}</CtaContents></Link>;
}

export function AnimatedButton({children,className='',...props}:ComponentPropsWithRef<'button'>){
 return <button {...props} className={`animated-button ${className}`.trim()}><CtaContents>{children}</CtaContents></button>;
}
