import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import Piano from '../../learning/Piano'
import PracticeKit from '../../learning/PracticeKit'
import '../student.css'

const instruments = ['piano', 'guitar', 'drums']

export default function PracticeLabPage() {
  const { t } = useTranslation()
  const [instrument, setInstrument] = useState('piano')

  return <section className="student-practice-page">
    <header className="student-heading-row">
      <div><p className="student-kicker">{t('practice.kicker')}</p><h1>{t('practice.title')}</h1><p className="student-muted">{t('practice.description')}</p></div>
      <a className="student-button" href="/courses">{t('practice.findCourse')}</a>
    </header>
    <nav className="student-practice-tabs" aria-label={t('practice.chooseInstrument')}>
      {instruments.map((item) => <button key={item} type="button" className={instrument === item ? 'active' : ''} aria-pressed={instrument === item} onClick={() => setInstrument(item)}>{t(`practice.${item}`)}</button>)}
    </nav>
    <section className="student-card student-practice-card">
      <h2>{t(`practice.${instrument}`)}</h2>
      <p>{t(`practice.${instrument}Hint`)}</p>
      {instrument === 'piano' ? <Piano /> : <PracticeKit instrument={instrument} />}
    </section>
    <p className="student-practice-note">{t('practice.browserAudioNote')}</p>
  </section>
}
