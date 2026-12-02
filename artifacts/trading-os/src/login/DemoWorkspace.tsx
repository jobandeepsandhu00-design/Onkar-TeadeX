import { useState } from 'react';
import { ArrowLeft, RotateCcw, TrendingUp } from 'lucide-react';
import './demo.css';
const trades = [
  { id:1, symbol:'EUR/USD', side:'Buy', setup:'Breakout & retest', pnl:320 },
  { id:2, symbol:'GBP/USD', side:'Sell', setup:'Liquidity sweep', pnl:-125 },
  { id:3, symbol:'XAU/USD', side:'Buy', setup:'Trend continuation', pnl:480 },
  { id:4, symbol:'USD/JPY', side:'Buy', setup:'Range breakout', pnl:210 },
  { id:5, symbol:'EUR/USD', side:'Sell', setup:'Resistance rejection', pnl:-100 },
  { id:6, symbol:'XAU/USD', side:'Buy', setup:'Breakout & retest', pnl:365 },
];
const money = (value:number) => new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(value);
/** Standalone sample workspace: no auth, API, database or account-storage imports. */
export default function DemoWorkspace({onExit}:{onExit:()=>void}) {
  const [filter,setFilter]=useState('All');
  const [selected,setSelected]=useState<number|null>(null);
  const [notes,setNotes]=useState<Record<number,string>>({});
  const [tab,setTab]=useState('Overview');
  const active=trades.find(t=>t.id===selected);
  const pnl=trades.reduce((sum,t)=>sum+t.pnl,0);
  return <main className="otx-demo">
    <header><span>ONKAR <b>TRADEX</b></span><button onClick={onExit}><ArrowLeft size={16}/>Back to sign in</button></header>
    <div className="demo-notice" role="status">DEMO WORKSPACE · Sample data only. No live prices or orders. Notes reset when you leave.</div>
    <div className="demo-heading"><div><p>YOUR TRADING WORKSPACE</p><h1>Explore your edge.</h1><span>Review sample performance, filter trades, and try journal notes.</span></div><button onClick={()=>{setNotes({});setFilter('All');setSelected(null);setTab('Overview');}}><RotateCcw size={15}/>Reset demo</button></div>
    <nav aria-label="Demo navigation">{['Overview','Journal'].map(item=><button key={item} aria-pressed={tab===item} onClick={()=>setTab(item)}>{item}</button>)}</nav>
    {tab==='Overview' && <><section className="demo-metrics" aria-label="Sample account statistics">{[['Sample balance',money(25000+pnl)],['Net profit',money(pnl)],['Win rate','66.7%'],['Completed trades','6']].map(([label,value])=><article key={label}><span>{label}</span><strong>{value}</strong></article>)}</section><section className="demo-equity"><div><h2>Sample equity curve</h2><span>6 illustrative trades · Starting balance $25,000</span></div><svg viewBox="0 0 900 150" role="img" aria-label="Sample account balance rises from 25,000 to 26,150 dollars over six trades"><defs><linearGradient id="demo-fill" x1="0" y1="0" x2="0" y2="1"><stop stopColor="#48d6a9" stopOpacity=".3"/><stop offset="1" stopColor="#48d6a9" stopOpacity="0"/></linearGradient></defs><path d="M10 140 L155 104 L300 118 L445 64 L590 40 L735 51 L890 10 L890 150 L10 150Z" fill="url(#demo-fill)"/><path d="M10 140 L155 104 L300 118 L445 64 L590 40 L735 51 L890 10" fill="none" stroke="#65deb5" strokeWidth="3"/></svg></section></>}
    <section className="demo-journal"><div className="demo-table-heading"><h2>{tab==='Overview'?'Recent sample trades':'Sample trading journal'}</h2><label>Result <select value={filter} onChange={e=>setFilter(e.target.value)}><option>All</option><option>Wins</option><option>Losses</option></select></label></div><div className="demo-table-scroll"><table><thead><tr><th>Market</th><th>Direction</th><th>Setup</th><th>Net P&amp;L</th><th>Journal</th></tr></thead><tbody>{trades.filter(t=>filter==='All'||(filter==='Wins'?t.pnl>0:t.pnl<0)).map(t=><tr key={t.id}><td>{t.symbol}</td><td>{t.side}</td><td>{t.setup}</td><td className={t.pnl>0?'demo-profit':'demo-loss'}>{money(t.pnl)}</td><td><button onClick={()=>setSelected(t.id)}>{notes[t.id]?'Edit note':'Add note'}</button></td></tr>)}</tbody></table></div></section>
    {active&&<section className="demo-note" aria-label="Trade note"><h2>{active.symbol} · {active.setup}</h2><label htmlFor="demo-note">Practice a journal reflection</label><textarea id="demo-note" value={notes[active.id]||''} onChange={e=>setNotes({...notes,[active.id]:e.target.value})} placeholder="What went well? What would you improve?"/><p>Saved for this demo visit only.</p><button onClick={()=>setSelected(null)}>Done</button></section>}
    <footer><TrendingUp size={18}/><span>Ready for your own journal?</span><button onClick={onExit}>Sign in or create an account →</button></footer>
  </main>;
}
