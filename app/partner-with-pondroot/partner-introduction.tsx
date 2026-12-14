'use client';
import Link from 'next/link';
import { useText } from '../language';

export function PartnerIntroduction() {
  const t = useText();
  return <>
    <section className="partner-hero" aria-labelledby="partner-heading">
      <div className="partner-hero-inner">
        <p className="eyebrow">{t('THE ROOTED NETWORK','LA RED ROOTED NETWORK')}</p>
        <h1 id="partner-heading">{t('See potential.','Ve el potencial.')}<br/>{t('Create opportunity.','Crea oportunidades.')}</h1>
        <p>{t('Join a growing initiative dedicated to opening doors for people rebuilding their lives. Together, we can create meaningful paths to work and stronger communities.','Únete a una iniciativa que abre puertas a personas que están reconstruyendo sus vidas. Juntos podemos crear caminos hacia el empleo y comunidades más fuertes.')}</p>
        <a className="partner-hero-cta" href="#partner-form-title">{t('Become a Rooted Partner','Conviértete en socio de Rooted Network')} <span aria-hidden="true">↓</span></a>
      </div>
      <Link className="partner-hero-about" href="/about">
        {t('About','Acerca de')} <span aria-hidden="true">→</span>
      </Link>
    </section>
    <section className="partner-benefits partner-content" aria-labelledby="partner-benefits-title">
      <p className="eyebrow">{t('BUILD WITH US','CONSTRUYAMOS JUNTOS')}</p>
      <h2 id="partner-benefits-title">{t('Become a founding employer partner','Conviértete en socio empleador fundador')}</h2>
      <div className="partner-benefit-grid">
        <article><span className="partner-icon" aria-hidden="true">✦</span><h3>{t('Connect with overlooked talent','Conecta con talento que suele pasar desapercibido')}</h3><p>{t('Meet people motivated to work, grow their skills, and build meaningful careers.','Conoce a personas motivadas para trabajar, desarrollar sus habilidades y construir carreras con propósito.')}</p></article>
        <article><span className="partner-icon" aria-hidden="true">↗</span><h3>{t('Support meaningful second chances','Apoya segundas oportunidades')}</h3><p>{t('Help create room for professional growth, employment, and lasting stability.','Ayuda a crear espacio para el crecimiento profesional, el empleo y la estabilidad duradera.')}</p></article>
        <article><span className="partner-icon" aria-hidden="true">◎</span><h3>{t('Help shape inclusive employment','Ayuda a crear un empleo más inclusivo')}</h3><p>{t('Be part of an initiative working toward more accessible paths to work.','Forma parte de una iniciativa que trabaja para abrir más caminos hacia el empleo.')}</p></article>
      </div>
    </section>
    <section className="partner-value" aria-labelledby="partner-value-title"><div className="partner-content"><h2 id="partner-value-title">{t('Good for people. Meaningful for business.','Bueno para las personas. Valioso para las empresas.')}</h2><p>{t('Broaden your talent pool and strengthen your commitment to inclusive hiring. Let’s explore what a partnership could look like.','Amplía tu grupo de posibles candidatos y fortalece tu compromiso con la contratación inclusiva. Conversemos sobre cómo podría ser una colaboración.')}</p><p className="partner-honesty">{t('Pondroot is building its first partnerships. An inquiry starts a conversation; it does not make an organization an approved partner or create a job opening.','Pondroot está construyendo sus primeras alianzas. Una consulta inicia una conversación; no aprueba a una organización como socia ni crea una vacante.')}</p></div></section>
  </>;
}
