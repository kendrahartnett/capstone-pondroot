'use client';
import Image from 'next/image';
import Link from 'next/link';
import { useText } from './language';
import './footer.css';

export function PublicFooter() {
  const t = useText();
  return <footer className="pondroot-footer">
    <div className="footer-inner">
      <div className="footer-intro"><Link href="/" aria-label={t('Pondroot home','Inicio de Pondroot')}><Image src="/brand/pondroot-wordmark.png" width={2172} height={724} alt="Pondroot" className="wordmark" /></Link><p>{t('Helping people recognize their strengths and take their next step toward employment.','Ayudamos a las personas a reconocer sus fortalezas y dar su próximo paso hacia el empleo.')}</p></div>
      <div className="footer-group"><h2>{t('Explore','Explora')}</h2><Link href="/learn">{t('Getting Ready for Work','Prepararse para trabajar')}</Link><Link href="/documents">{t('What You Need to Get Hired','Lo que necesitas para empezar a trabajar')}</Link><Link href="/about">{t('About Pondroot','Acerca de Pondroot')}</Link></div>
      <div className="footer-group"><h2>{t('Connect','Conecta')}</h2><Link href="/partner-with-pondroot">{t('Partner With Pondroot →','Colabora con Pondroot →')}</Link><Link href="/contact">{t('Contact Us','Contáctanos')}</Link><span>{t('Privacy Policy','Política de privacidad')}</span><span>{t('Terms of Use','Términos de uso')}</span></div>
    </div>
    <p className="footer-copyright">© 2026 Pondroot</p>
  </footer>;
}
