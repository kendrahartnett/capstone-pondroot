'use client';
import './save-status.css';
import {useText} from './language';
export type SaveState='unsaved'|'saving'|'saved'|'error'|'idle';
export function SaveStatus({state,demo=false}:{state:SaveState;demo?:boolean}){
 const t=useText();if(state==='idle')return null;
 const message=state==='saving'?t('Saving…','Guardando…'):state==='saved'?demo?t('✓ Kept for this preview','✓ Conservado en esta vista previa'):t('✓ Saved to My Pondroot','✓ Guardado en Mi Pondroot'):state==='error'?t('Save not confirmed — try again','Guardado sin confirmar — reintenta'):t('Unsaved changes','Cambios sin guardar');
 return <span className="save-status" data-state={state} role="status">{message}</span>;
}
