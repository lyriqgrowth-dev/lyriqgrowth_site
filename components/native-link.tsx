import type {AnchorHTMLAttributes} from 'react';
/** Full-page navigation keeps public routes usable even before JavaScript hydrates. */
export default function Link(props:AnchorHTMLAttributes<HTMLAnchorElement>){return <a {...props}/>}
