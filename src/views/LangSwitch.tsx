import { useT, useLang } from '../i18n';
import { C, FONT, Icon } from '../ui';

export default function LangSwitch() {
  const [lang, setLang] = useLang();
  const tr = useT();
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, border: `1px solid #c5cad0`, borderRadius: 6, padding: 2, background: '#fff' }} title={tr('lang_tr') + ' / ' + tr('lang_en')}>
      <span style={{ display: 'flex', color: C.muted, padding: '0 4px' }}>{Icon.globe}</span>
      {(['tr', 'en'] as const).map((l) => (
        <button key={l} onClick={() => setLang(l)} style={{ height: 26, padding: '0 8px', borderRadius: 5, border: 'none', background: lang === l ? C.teal : 'transparent', color: lang === l ? '#fff' : C.muted, fontSize: 12, fontWeight: 700, cursor: 'pointer', fontFamily: FONT, textTransform: 'uppercase' }}>{l}</button>
      ))}
    </div>
  );
}
