import { useState, useEffect, useRef } from "react";
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer
} from "recharts";
import {
  LayoutDashboard, TrendingUp, FileText, Bell, Sparkles,
  ChevronDown, Search, Upload, Settings, AlertTriangle,
  ArrowUpRight, ArrowDownRight, Building2, Star, Filter,
  Download, Shield, Zap, X, Check, CheckCircle
} from "lucide-react";

// ─────────────────────────────────────────────
// THEME
// ─────────────────────────────────────────────
const T = {
  bg:        "#EEF0F7",
  surface:   "#FFFFFF",
  surfaceHi: "#F5F7FC",
  sidebar:   "#FFFFFF",
  border:    "rgba(0,0,0,0.08)",
  borderHi:  "rgba(0,0,0,0.15)",
  gold:      "#D97706",
  teal:      "#0891B2",
  red:       "#DC2626",
  green:     "#059669",
  blue:      "#2563EB",
  purple:    "#7C3AED",
  orange:    "#EA580C",
  text:      "#0F172A",
  muted:     "#64748B",
  dim:       "#CBD5E1",
  cGold:     "#F59E0B",
  cTeal:     "#06B6D4",
  cBlue:     "#3B82F6",
  cPurple:   "#8B5CF6",
  cOrange:   "#F97316",
  cGreen:    "#10B981",
  cDim:      "#94A3B8",
};

// ─────────────────────────────────────────────
// DATA
// ─────────────────────────────────────────────
let trailHistory = [
  { m:"Sep", gross:0, net:0, loans:0, days:30 },
  { m:"Oct", gross:0, net:0, loans:0, days:31 },
  { m:"Nov", gross:0, net:0, loans:0, days:30 },
  { m:"Dec", gross:0, net:0, loans:0, days:31 },
  { m:"Jan", gross:0, net:0, loans:0, days:31 },
  { m:"Feb", gross:2123.81, net:1930.74, loans:28, days:28 },
  { m:"Mar", gross:2395.73, net:2177.94, loans:30, days:31 },
  { m:"Apr", gross:2459.85, net:2236.23, loans:29, days:30 },
  { m:"May", gross:2639.17, net:2399.25, loans:30, days:31 },
  { m:"Jun", gross:2596.45, net:2360.41, loans:30, days:30 },
  { m:"Jul", gross:2177.11, net:1979.19, loans:32, days:31 },
  { m:"Aug", gross:2597.63, net:2361.48, loans:32, days:31 }
];

// Day-normalisation helpers
// Lenders pay trail on a daily accrual basis. Normalising to a standard
// number of days removes calendar-driven distortion so brokers can compare
// true portfolio performance month-over-month.
const STD_DAYS = 30; // industry-standard 30-day comparison basis
const normTrail = (gross, days, std) => Math.round(gross * (std || STD_DAYS) / days);

// Pre-compute normalised data (30-day basis)
let normHistory = [];
function recomputeNormHistory() {
  normHistory = trailHistory.map((d, i) => {
    const norm = normTrail(d.gross, d.days);
    const prev = i > 0 ? trailHistory[i - 1] : null;
    const prevNorm = prev ? normTrail(prev.gross, prev.days) : null;
    const actMoM  = prev ? +((d.gross - prev.gross) / prev.gross * 100).toFixed(1) : null;
    const nrmMoM  = prevNorm ? +((norm - prevNorm) / prevNorm * 100).toFixed(1) : null;
    const distortion = actMoM != null && nrmMoM != null
      ? +((actMoM - nrmMoM).toFixed(1)) : null;
    return { ...d, norm, actMoM, nrmMoM, distortion, perDay: Math.round(d.gross / d.days) };
  });
}
recomputeNormHistory();

const lenders = [
  { name:"NAB Broker", trail:4474, loans:28, pct:26.3, color:"#F59E0B" },
  { name:"Macquarie", trail:3683, loans:28, pct:21.7, color:"#06B6D4" },
  { name:"Shift Financial", trail:3623, loans:85, pct:21.3, color:"#3B82F6" },
  { name:"NAB", trail:2216, loans:21, pct:13.0, color:"#8B5CF6" },
  { name:"Bluestone Mortgages", trail:838, loans:13, pct:4.9, color:"#F97316" },
  { name:"La Trobe", trail:665, loans:7, pct:3.9, color:"#10B981" },
  { name:"Resimac Limited", trail:566, loans:7, pct:3.3, color:"#94A3B8" },
  { name:"Westpac/Commercial", trail:404, loans:7, pct:2.4, color:"#EC4899" },
  { name:"AMP", trail:384, loans:7, pct:2.3, color:"#14B8A6" },
  { name:"ANZ/Business", trail:139, loans:7, pct:0.8, color:"#64748B" },
  { name:"ST George Bank", trail:0, loans:1, pct:0.0, color:"#A78BFA" }
];

const ALERTS = [
  { id:1, sev:"high",   title:"NAB Combined Exposure 39.3% — Critical Risk", desc:"NAB Broker (26.3%) + NAB Commercial (13.0%) combined represents 39.3% of your total trail book — more than twice the safe single-lender threshold of 25%. Any NAB policy change, rate adjustment or trail cut would materially impact your income.", lender:"NAB Broker", amount:null },
  { id:2, sev:"high",   title:"July Trail Drop 16.1% — 10 Loans Missing",   desc:"July 2025 trail fell from $2,596 to $2,177 (−16.1%) with loan count dropping from 42 to 32. Ten accounts present in June are absent in July. Investigate possible refinances, clawbacks or statement errors with your aggregator.", lender:"Multiple", amount:-419 },
  { id:3, sev:"high",   title:"ST George — $312K Loan Generating $0 Trail",  desc:"Account with $312,899 balance at ST George Bank shows $0.00 trail income this period. This account may have been discharged, refinanced, or have a data error in the statement. Contact ST George or your aggregator immediately.", lender:"ST George", amount:0 },
  { id:4, sev:"medium", title:"La Trobe — $491K Loan with Zero Trail",        desc:"A La Trobe Commercial loan with $490,684 outstanding balance generated $0 trail income in August 2025. Given the loan size, this could represent approximately $490–$735 in missing monthly income. Verify if this loan is still active.", lender:"La Trobe Commercial", amount:0 },
  { id:5, sev:"low",    title:"Shift Financial: Low Trail Yield Per Loan",    desc:"Shift Financial represents 55% of all loans (157 accounts) but only 21.3% of total trail — an average of just $23/loan/month vs NAB's $160/loan/month. Review whether continuing to settle with Shift is optimal for your trail income strategy.", lender:"Shift Financial", amount:null },
];

const INSIGHTS = [
  { id:1, pri:"critical", badge:"Immediate Action", title:"NAB Concentration 39.3% — Highest Risk in Your Book",
    body:"Your combined NAB exposure (NAB Broker 26.3% + NAB Commercial 13.0%) is 39.3% of total trail income — nearly double the industry-recommended 25% cap per lender group. If NAB adjusts their commercial trail rates or restructures their broker commissions (as they did in 2022), you could lose up to $6,689/month overnight. Recommended action: For the next 6 months, direct new commercial settlements exclusively to Macquarie, Westpac, or ANZ to rebalance this exposure below 30%." },
  { id:2, pri:"critical", badge:"Revenue Recovery", title:"$0 Trail on $803K Combined Balances — Potential $803–$1,200/month Lost",
    body:"Two significant accounts are generating zero trail: ST George Bank ($312,899 balance) and La Trobe Commercial ($490,684 balance). Combined, these loans should be generating approximately $803–$1,200 per month based on typical trail rates. These accounts may have been discharged, the trail period may have ended, or there may be a statement error. Contact your aggregator or lender BDMs within 48 hours to investigate." },
  { id:3, pri:"warning",  badge:"Trend Alert",      title:"July 2025 Dip: 10 Accounts Dropped Off the Statement",
    body:"Trail income dropped 16.1% in July 2025 (from $2,596 to $2,177) as loan count fell from 42 to 32 accounts. This pattern — accounts present one month, absent the next — is typically caused by client refinancing, loan discharge, or aggregator statement errors. Run a reconciliation against your June statement to identify which 10 accounts disappeared and whether they represent genuine payoffs or reportable errors." },
  { id:4, pri:"warning",  badge:"Efficiency Gap",   title:"Shift Financial: 157 Loans, Only $23/Loan — Review Strategy",
    body:"Shift Financial is your largest lender by loan count (157 loans, 55% of your book) but only your 3rd largest by trail income ($23.08/loan/month average). Compare this to NAB Broker's $160/loan/month average. The low per-loan yield is typical for short-term commercial and equipment finance (Shift Financial's specialty). Consider whether new Shift settlements are the best use of your origination capacity, or whether steering clients toward longer-duration residential or commercial mortgages with higher trail would better serve your recurring income goals." },
  { id:5, pri:"positive", badge:"Strong Recovery",  title:"August Bounce-Back: Trail Up 19.3% from July Lows",
    body:"After a concerning July dip, August 2025 trail recovered strongly to $2,597.63 — nearly matching May's peak of $2,639. Loan count grew to 46 (the highest in 7 months), with new accounts from Shift Financial, NAB, and Macquarie driving the recovery. At current trajectory and assuming the July dip was one-time, your 6-month trail average of $2,415/month annualises to approximately $28,980/year. Growing loan count by 10% would push monthly trail above the $2,800 milestone." },
];

let LOANS = [
  { id:"324949072", client:"Foo", lender:"AMP", balance:367777.07, trail:52.76, trailEx:47.96, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"14 Feb 2023", invoiceDate:"16 Apr 2025" },
  { id:"735258176", client:"RA", lender:"ANZ/Business", balance:120000.0, trail:18.41, trailEx:16.74, change:0, status:"reduced", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"12 Nov 2024", invoiceDate:"16 Apr 2025" },
  { id:"201377001", client:"Rub", lender:"Bluestone", balance:491566.48, trail:0.0, trailEx:0.0, change:0, status:"missing", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"25 Mar 2022", invoiceDate:"16 Apr 2025" },
  { id:"202075501", client:"Trace", lender:"Bluestone", balance:589359.62, trail:81.04, trailEx:73.67, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"08 Sep 2023", invoiceDate:"16 Apr 2025" },
  { id:"406188049", client:"Mrs AN", lender:"La Trobe", balance:489382.71, trail:103.07, trailEx:93.7, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"20 Feb 2023", invoiceDate:"16 Apr 2025" },
  { id:"172220", client:"ASF P", lender:"Macquarie", balance:527514.72, trail:111.29, trailEx:101.17, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Apr 2025" },
  { id:"243719", client:"ASF P", lender:"Macquarie", balance:527514.72, trail:111.29, trailEx:101.17, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Apr 2025" },
  { id:"268906", client:"ASF P", lender:"Macquarie", balance:775370.37, trail:163.57, trailEx:148.7, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Apr 2025" },
  { id:"294956", client:"ASF P", lender:"Macquarie", balance:527514.72, trail:111.29, trailEx:101.17, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Apr 2025" },
  { id:"190084144", client:"Dixon", lender:"NAB Broker", balance:1225675.09, trail:206.86, trailEx:188.05, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"19 Apr 2022", invoiceDate:"16 Apr 2025" },
  { id:"335111415", client:"Daibert", lender:"NAB Broker", balance:322163.84, trail:40.78, trailEx:37.07, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"18 Jan 2024", invoiceDate:"16 Apr 2025" },
  { id:"749856476", client:"Dixon", lender:"NAB Broker", balance:986575.41, trail:166.5, trailEx:151.36, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"22 Nov 2024", invoiceDate:"16 Apr 2025" },
  { id:"903127969", client:"Berreto", lender:"NAB Broker", balance:1035176.94, trail:131.03, trailEx:119.12, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"14 Mar 2024", invoiceDate:"16 Apr 2025" },
  { id:"229940287", client:"TND", lender:"NAB", balance:405437.0, trail:62.2, trailEx:56.55, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"26 Apr 2024", invoiceDate:"16 Apr 2025" },
  { id:"586000461", client:"KITA", lender:"NAB", balance:420331.0, trail:64.49, trailEx:58.63, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"19 Jul 2023", invoiceDate:"16 Apr 2025" },
  { id:"870657313", client:"C Al", lender:"NAB", balance:1020495.0, trail:156.57, trailEx:142.34, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"18 Nov 2021", invoiceDate:"16 Apr 2025" },
  { id:"12392314130", client:"Subekti", lender:"Resimac", balance:592344.05, trail:74.98, trailEx:68.16, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"22 Aug 2022", invoiceDate:"16 Apr 2025" },
  { id:"LAI-00088888", client:"Sol", lender:"Shift Financial", balance:1401.32, trail:0.56, trailEx:0.51, change:0, status:"reduced", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"23 Jun 2022", invoiceDate:"16 Apr 2025" },
  { id:"LAI-00089237", client:"Asia P", lender:"Shift Financial", balance:58137.8, trail:27.94, trailEx:25.4, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"24 Jun 2022", invoiceDate:"16 Apr 2025" },
  { id:"LAI-00124387", client:"The T for Roh", lender:"Shift Financial", balance:152529.8, trail:73.21, trailEx:66.56, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"21 Mar 2023", invoiceDate:"16 Apr 2025" },
  { id:"LAI-00124586", client:"The T for Atk", lender:"Shift Financial", balance:28027.38, trail:13.55, trailEx:12.32, change:0, status:"reduced", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"15 Mar 2023", invoiceDate:"16 Apr 2025" },
  { id:"LAI-00125739", client:"BB N", lender:"Shift Financial", balance:34843.3, trail:16.76, trailEx:15.23, change:0, status:"reduced", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"23 Mar 2023", invoiceDate:"16 Apr 2025" },
  { id:"LAI-00126890", client:"Proj E", lender:"Shift Financial", balance:347065.04, trail:17.1, trailEx:15.54, change:0, status:"reduced", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"06 Apr 2023", invoiceDate:"16 Apr 2025" },
  { id:"LAI-00134191", client:"Oce", lender:"Shift Financial", balance:310300.6, trail:148.79, trailEx:135.26, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"10 May 2023", invoiceDate:"16 Apr 2025" },
  { id:"LAI-00162467", client:"Proj D", lender:"Shift Financial", balance:63505.5, trail:18.24, trailEx:16.58, change:0, status:"reduced", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"20 Oct 2023", invoiceDate:"16 Apr 2025" },
  { id:"LAI-00203138", client:"Nept", lender:"Shift Financial", balance:195979.56, trail:56.37, trailEx:51.24, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"21 May 2024", invoiceDate:"16 Apr 2025" },
  { id:"LAI-00241693", client:"Bps", lender:"Shift Financial", balance:144566.18, trail:41.66, trailEx:37.88, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"19 Nov 2024", invoiceDate:"16 Apr 2025" },
  { id:"TB2088444242", client:"BOON", lender:"Westpac Business/Commercial", balance:634016.0, trail:53.5, trailEx:48.64, change:0, status:"active", month:"Feb 2025", rctiStart:"01 Feb 2025", rctiEnd:"28 Feb 2025", settleDate:"16 Jul 2021", invoiceDate:"16 Apr 2025" },
  { id:"324949072", client:"Foo", lender:"AMP", balance:365588.26, trail:58.06, trailEx:52.78, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"14 Feb 2023", invoiceDate:"16 May 2025" },
  { id:"735258176", client:"RA", lender:"ANZ/Business", balance:120000.0, trail:20.38, trailEx:18.53, change:0, status:"reduced", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"12 Nov 2024", invoiceDate:"16 May 2025" },
  { id:"201377001", client:"Rub", lender:"Bluestone", balance:491566.52, trail:0.0, trailEx:0.0, change:0, status:"missing", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"25 Mar 2022", invoiceDate:"16 May 2025" },
  { id:"202075501", client:"Trace", lender:"Bluestone", balance:588823.91, trail:80.96, trailEx:73.6, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"08 Sep 2023", invoiceDate:"16 May 2025" },
  { id:"406188049", client:"Mrs AN", lender:"La Trobe", balance:489021.48, trail:113.96, trailEx:103.6, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"20 Feb 2023", invoiceDate:"16 May 2025" },
  { id:"172220", client:"ASF P", lender:"Macquarie", balance:524192.91, trail:122.43, trailEx:111.3, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"22 Aug 2024", invoiceDate:"16 May 2025" },
  { id:"243719", client:"ASF P", lender:"Macquarie", balance:524192.91, trail:122.43, trailEx:111.3, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"22 Aug 2024", invoiceDate:"16 May 2025" },
  { id:"268906", client:"ASF P", lender:"Macquarie", balance:765708.96, trail:178.84, trailEx:162.58, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"22 Aug 2024", invoiceDate:"16 May 2025" },
  { id:"294956", client:"ASF P", lender:"Macquarie", balance:524192.91, trail:122.43, trailEx:111.3, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"22 Aug 2024", invoiceDate:"16 May 2025" },
  { id:"190084144", client:"Dixon", lender:"NAB Broker", balance:1223259.69, trail:228.57, trailEx:207.79, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"19 Apr 2022", invoiceDate:"16 May 2025" },
  { id:"335111415", client:"Daibert", lender:"NAB Broker", balance:287539.83, trail:40.29, trailEx:36.63, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"18 Jan 2024", invoiceDate:"16 May 2025" },
  { id:"749856476", client:"Dixon", lender:"NAB Broker", balance:985123.11, trail:184.07, trailEx:167.34, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"22 Nov 2024", invoiceDate:"16 May 2025" },
  { id:"903127969", client:"Berreto", lender:"NAB Broker", balance:1033035.6, trail:144.77, trailEx:131.61, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"14 Mar 2024", invoiceDate:"16 May 2025" },
  { id:"229940287", client:"TND", lender:"NAB", balance:397211.0, trail:67.47, trailEx:61.34, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"26 Apr 2024", invoiceDate:"16 May 2025" },
  { id:"586000461", client:"KITA", lender:"NAB", balance:419854.0, trail:71.32, trailEx:64.84, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"19 Jul 2023", invoiceDate:"16 May 2025" },
  { id:"870657313", client:"C Al", lender:"NAB", balance:1017524.0, trail:172.84, trailEx:157.13, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"18 Nov 2021", invoiceDate:"16 May 2025" },
  { id:"12392314130", client:"Subekti", lender:"Resimac", balance:591758.83, trail:82.93, trailEx:75.39, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"22 Aug 2022", invoiceDate:"16 May 2025" },
  { id:"LAI-00088888", client:"Sol", lender:"Shift Financial", balance:1376.42, trail:0.62, trailEx:0.56, change:0, status:"reduced", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"23 Jun 2022", invoiceDate:"16 May 2025" },
  { id:"LAI-00089237", client:"Asia P", lender:"Shift Financial", balance:60149.62, trail:31.8, trailEx:28.91, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"24 Jun 2022", invoiceDate:"16 May 2025" },
  { id:"LAI-00124387", client:"The T for Roh", lender:"Shift Financial", balance:246940.84, trail:130.99, trailEx:119.08, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"21 Mar 2023", invoiceDate:"16 May 2025" },
  { id:"LAI-00124586", client:"The T for Atk", lender:"Shift Financial", balance:28195.76, trail:14.97, trailEx:13.61, change:0, status:"reduced", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"15 Mar 2023", invoiceDate:"16 May 2025" },
  { id:"LAI-00125739", client:"BB N", lender:"Shift Financial", balance:34745.08, trail:18.41, trailEx:16.73, change:0, status:"reduced", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"23 Mar 2023", invoiceDate:"16 May 2025" },
  { id:"LAI-00126890", client:"Proj E", lender:"Shift Financial", balance:53459.16, trail:3.47, trailEx:3.15, change:0, status:"reduced", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"06 Apr 2023", invoiceDate:"16 May 2025" },
  { id:"LAI-00134191", client:"Oce", lender:"Shift Financial", balance:305275.2, trail:162.06, trailEx:147.32, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"10 May 2023", invoiceDate:"16 May 2025" },
  { id:"LAI-00162467", client:"Proj D", lender:"Shift Financial", balance:88123.34, trail:28.06, trailEx:25.51, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"20 Oct 2023", invoiceDate:"16 May 2025" },
  { id:"LAI-00203138", client:"Nept", lender:"Shift Financial", balance:195106.02, trail:62.14, trailEx:56.49, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"21 May 2024", invoiceDate:"16 May 2025" },
  { id:"LAI-00209485", client:"T B", lender:"Shift Financial", balance:7987.62, trail:0.9, trailEx:0.81, change:0, status:"reduced", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"27 Jun 2024", invoiceDate:"16 May 2025" },
  { id:"LAI-00210095", client:"Proj", lender:"Shift Financial", balance:298443.8, trail:26.97, trailEx:24.52, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"19 Jun 2024", invoiceDate:"16 May 2025" },
  { id:"LAI-00241693", client:"Bps", lender:"Shift Financial", balance:139526.58, trail:44.49, trailEx:40.44, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"19 Nov 2024", invoiceDate:"16 May 2025" },
  { id:"TB2088444242", client:"BOON", lender:"Westpac Business/Commercial", balance:632594.0, trail:59.1, trailEx:53.73, change:0, status:"active", month:"Mar 2025", rctiStart:"01 Mar 2025", rctiEnd:"31 Mar 2025", settleDate:"16 Jul 2021", invoiceDate:"16 May 2025" },
  { id:"324949072", client:"Foo", lender:"AMP", balance:363473.54, trail:55.87, trailEx:50.79, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"14 Feb 2023", invoiceDate:"16 Jun 2025" },
  { id:"735258176", client:"RA", lender:"ANZ/Business", balance:120000.0, trail:19.73, trailEx:17.94, change:0, status:"reduced", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"12 Nov 2024", invoiceDate:"16 Jun 2025" },
  { id:"202075501", client:"Trace", lender:"Bluestone", balance:588145.47, trail:80.87, trailEx:73.52, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"08 Sep 2023", invoiceDate:"16 Jun 2025" },
  { id:"406188049", client:"Mrs AN", lender:"La Trobe", balance:488578.76, trail:110.28, trailEx:100.25, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"20 Feb 2023", invoiceDate:"16 Jun 2025" },
  { id:"172220", client:"ASF P", lender:"Macquarie", balance:520856.0, trail:117.73, trailEx:107.03, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Jun 2025" },
  { id:"243719", client:"ASF P", lender:"Macquarie", balance:520856.0, trail:117.73, trailEx:107.03, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Jun 2025" },
  { id:"268906", client:"ASF P", lender:"Macquarie", balance:759591.28, trail:171.69, trailEx:156.08, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Jun 2025" },
  { id:"294956", client:"ASF P", lender:"Macquarie", balance:520856.0, trail:117.73, trailEx:107.03, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Jun 2025" },
  { id:"190084144", client:"Dixon", lender:"NAB Broker", balance:1222585.78, trail:221.07, trailEx:200.97, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"19 Apr 2022", invoiceDate:"16 Jun 2025" },
  { id:"335111415", client:"Daibert", lender:"NAB Broker", balance:280730.91, trail:38.07, trailEx:34.61, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"18 Jan 2024", invoiceDate:"16 Jun 2025" },
  { id:"749856476", client:"Dixon", lender:"NAB Broker", balance:983810.62, trail:177.89, trailEx:161.72, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"22 Nov 2024", invoiceDate:"16 Jun 2025" },
  { id:"903127969", client:"Berreto", lender:"NAB Broker", balance:1034637.84, trail:140.32, trailEx:127.56, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"14 Mar 2024", invoiceDate:"16 Jun 2025" },
  { id:"229940287", client:"TND", lender:"NAB", balance:488286.0, trail:80.27, trailEx:72.97, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"26 Apr 2024", invoiceDate:"16 Jun 2025" },
  { id:"586000461", client:"KITA", lender:"NAB", balance:419493.0, trail:68.96, trailEx:62.69, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"19 Jul 2023", invoiceDate:"16 Jun 2025" },
  { id:"870657313", client:"C Al", lender:"NAB", balance:1023053.0, trail:168.17, trailEx:152.88, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"18 Nov 2021", invoiceDate:"16 Jun 2025" },
  { id:"12392314130", client:"Subekti", lender:"Resimac", balance:591459.14, trail:80.21, trailEx:72.92, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"22 Aug 2022", invoiceDate:"16 Jun 2025" },
  { id:"LAI-00088888", client:"Sol", lender:"Shift Financial", balance:1350.44, trail:0.61, trailEx:0.55, change:0, status:"reduced", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"23 Jun 2022", invoiceDate:"16 Jun 2025" },
  { id:"LAI-00089237", client:"Asia P", lender:"Shift Financial", balance:52986.48, trail:27.21, trailEx:24.74, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"24 Jun 2022", invoiceDate:"16 Jun 2025" },
  { id:"LAI-00124387", client:"The T for Roh", lender:"Shift Financial", balance:347657.14, trail:178.59, trailEx:162.35, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"21 Mar 2023", invoiceDate:"16 Jun 2025" },
  { id:"LAI-00124586", client:"The T for Atk", lender:"Shift Financial", balance:28176.8, trail:14.62, trailEx:13.29, change:0, status:"reduced", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"15 Mar 2023", invoiceDate:"16 Jun 2025" },
  { id:"LAI-00125739", client:"BB N", lender:"Shift Financial", balance:34828.48, trail:17.91, trailEx:16.28, change:0, status:"reduced", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"23 Mar 2023", invoiceDate:"16 Jun 2025" },
  { id:"LAI-00126890", client:"Proj E", lender:"Shift Financial", balance:40948.9, trail:10.18, trailEx:9.26, change:0, status:"reduced", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"06 Apr 2023", invoiceDate:"16 Jun 2025" },
  { id:"LAI-00134191", client:"Oce", lender:"Shift Financial", balance:466283.66, trail:239.57, trailEx:217.79, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"10 May 2023", invoiceDate:"16 Jun 2025" },
  { id:"LAI-00162467", client:"Proj D", lender:"Shift Financial", balance:94793.34, trail:29.19, trailEx:26.54, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"20 Oct 2023", invoiceDate:"16 Jun 2025" },
  { id:"LAI-00203138", client:"Nept", lender:"Shift Financial", balance:196987.28, trail:60.72, trailEx:55.2, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"21 May 2024", invoiceDate:"16 Jun 2025" },
  { id:"LAI-00209485", client:"T B", lender:"Shift Financial", balance:23992.12, trail:7.35, trailEx:6.68, change:0, status:"reduced", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"27 Jun 2024", invoiceDate:"16 Jun 2025" },
  { id:"LAI-00210095", client:"Proj", lender:"Shift Financial", balance:149233.24, trail:8.56, trailEx:7.78, change:0, status:"reduced", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"19 Jun 2024", invoiceDate:"16 Jun 2025" },
  { id:"LAI-00241693", client:"Bps", lender:"Shift Financial", balance:135308.3, trail:41.7, trailEx:37.9, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"19 Nov 2024", invoiceDate:"16 Jun 2025" },
  { id:"TB2088444242", client:"BOON", lender:"Westpac Business/Commercial", balance:631032.0, trail:57.05, trailEx:51.86, change:0, status:"active", month:"Apr 2025", rctiStart:"01 Apr 2025", rctiEnd:"30 Apr 2025", settleDate:"16 Jul 2021", invoiceDate:"16 Jun 2025" },
  { id:"324949072", client:"Foo", lender:"AMP", balance:336931.32, trail:53.52, trailEx:48.65, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"14 Feb 2023", invoiceDate:"16 Jul 2025" },
  { id:"735258176", client:"RA", lender:"ANZ/Business", balance:120000.0, trail:20.38, trailEx:18.53, change:0, status:"reduced", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"12 Nov 2024", invoiceDate:"16 Jul 2025" },
  { id:"201377001", client:"Rub", lender:"Bluestone", balance:491047.02, trail:67.52, trailEx:61.38, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"25 Mar 2022", invoiceDate:"16 Jul 2025" },
  { id:"202075501", client:"Trace", lender:"Bluestone", balance:590975.26, trail:81.26, trailEx:73.87, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"08 Sep 2023", invoiceDate:"16 Jul 2025" },
  { id:"406188049", client:"Mrs AN", lender:"La Trobe", balance:488239.55, trail:113.77, trailEx:103.43, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"20 Feb 2023", invoiceDate:"16 Jul 2025" },
  { id:"172220", client:"ASF P", lender:"Macquarie", balance:517418.73, trail:120.85, trailEx:109.86, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Jul 2025" },
  { id:"243719", client:"ASF P", lender:"Macquarie", balance:517418.73, trail:120.85, trailEx:109.86, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Jul 2025" },
  { id:"268906", client:"ASF P", lender:"Macquarie", balance:753289.6, trail:175.95, trailEx:159.95, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Jul 2025" },
  { id:"294956", client:"ASF P", lender:"Macquarie", balance:517418.73, trail:120.85, trailEx:109.86, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Jul 2025" },
  { id:"190084144", client:"Dixon", lender:"NAB Broker", balance:1220066.0, trail:284.97, trailEx:259.06, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"19 Apr 2022", invoiceDate:"16 Jul 2025" },
  { id:"335111415", client:"Daibert", lender:"NAB Broker", balance:263410.36, trail:36.92, trailEx:33.56, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"18 Jan 2024", invoiceDate:"16 Jul 2025" },
  { id:"749856476", client:"Dixon", lender:"NAB Broker", balance:983087.89, trail:229.61, trailEx:208.74, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"22 Nov 2024", invoiceDate:"16 Jul 2025" },
  { id:"903127969", client:"Berreto", lender:"NAB Broker", balance:1033130.59, trail:144.78, trailEx:131.62, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"14 Mar 2024", invoiceDate:"16 Jul 2025" },
  { id:"229940287", client:"TND", lender:"NAB", balance:558730.0, trail:94.91, trailEx:86.28, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"26 Apr 2024", invoiceDate:"16 Jul 2025" },
  { id:"586000461", client:"KITA", lender:"NAB", balance:418964.0, trail:71.17, trailEx:64.7, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"19 Jul 2023", invoiceDate:"16 Jul 2025" },
  { id:"870657313", client:"C Al", lender:"NAB", balance:1021502.0, trail:173.52, trailEx:157.75, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"18 Nov 2021", invoiceDate:"16 Jul 2025" },
  { id:"12392314130", client:"Subekti", lender:"Resimac", balance:590176.28, trail:82.71, trailEx:75.19, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"22 Aug 2022", invoiceDate:"16 Jul 2025" },
  { id:"LAI-00088888", client:"Sol", lender:"Shift Financial", balance:1323.86, trail:0.61, trailEx:0.55, change:0, status:"reduced", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"23 Jun 2022", invoiceDate:"16 Jul 2025" },
  { id:"LAI-00089237", client:"Asia P", lender:"Shift Financial", balance:52229.38, trail:26.85, trailEx:24.41, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"24 Jun 2022", invoiceDate:"16 Jul 2025" },
  { id:"LAI-00124387", client:"The T for Roh", lender:"Shift Financial", balance:120579.82, trail:61.97, trailEx:56.34, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"21 Mar 2023", invoiceDate:"16 Jul 2025" },
  { id:"LAI-00124586", client:"The T for Atk", lender:"Shift Financial", balance:27738.6, trail:14.23, trailEx:12.93, change:0, status:"reduced", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"15 Mar 2023", invoiceDate:"16 Jul 2025" },
  { id:"LAI-00125739", client:"BB N", lender:"Shift Financial", balance:62237.98, trail:31.97, trailEx:29.07, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"23 Mar 2023", invoiceDate:"16 Jul 2025" },
  { id:"LAI-00126890", client:"Proj E", lender:"Shift Financial", balance:74162.64, trail:18.21, trailEx:16.55, change:0, status:"reduced", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"06 Apr 2023", invoiceDate:"16 Jul 2025" },
  { id:"LAI-00134191", client:"Oce", lender:"Shift Financial", balance:481376.38, trail:247.31, trailEx:224.83, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"10 May 2023", invoiceDate:"16 Jul 2025" },
  { id:"LAI-00162467", client:"Proj D", lender:"Shift Financial", balance:151912.02, trail:46.78, trailEx:42.53, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"20 Oct 2023", invoiceDate:"16 Jul 2025" },
  { id:"LAI-00203138", client:"Nept", lender:"Shift Financial", balance:195018.92, trail:60.18, trailEx:54.71, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"21 May 2024", invoiceDate:"16 Jul 2025" },
  { id:"LAI-00209485", client:"T B", lender:"Shift Financial", balance:35752.74, trail:11.01, trailEx:10.01, change:0, status:"reduced", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"27 Jun 2024", invoiceDate:"16 Jul 2025" },
  { id:"LAI-00210095", client:"Proj", lender:"Shift Financial", balance:331911.1, trail:27.22, trailEx:24.75, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"19 Jun 2024", invoiceDate:"16 Jul 2025" },
  { id:"LAI-00241693", client:"Bps", lender:"Shift Financial", balance:131164.48, trail:40.48, trailEx:36.8, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"19 Nov 2024", invoiceDate:"16 Jul 2025" },
  { id:"TB2088444242", client:"BOON", lender:"Westpac Business/Commercial", balance:629479.0, trail:58.81, trailEx:53.46, change:0, status:"active", month:"May 2025", rctiStart:"01 May 2025", rctiEnd:"31 May 2025", settleDate:"16 Jul 2021", invoiceDate:"16 Jul 2025" },
  { id:"324949072", client:"Foo", lender:"AMP", balance:337769.48, trail:51.92, trailEx:47.2, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"14 Feb 2023", invoiceDate:"18 Aug 2025" },
  { id:"735258176", client:"RA", lender:"ANZ/Business", balance:120000.0, trail:19.73, trailEx:17.94, change:0, status:"reduced", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"12 Nov 2024", invoiceDate:"18 Aug 2025" },
  { id:"201377001", client:"Rub", lender:"Bluestone", balance:490648.73, trail:67.46, trailEx:61.33, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"25 Mar 2022", invoiceDate:"18 Aug 2025" },
  { id:"202075501", client:"Trace", lender:"Bluestone", balance:588176.66, trail:80.87, trailEx:73.52, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"08 Sep 2023", invoiceDate:"18 Aug 2025" },
  { id:"406188049", client:"Mrs AN", lender:"La Trobe", balance:487740.06, trail:110.04, trailEx:100.04, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"20 Feb 2023", invoiceDate:"18 Aug 2025" },
  { id:"172220", client:"ASF P", lender:"Macquarie", balance:514189.34, trail:116.23, trailEx:105.66, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"22 Aug 2024", invoiceDate:"18 Aug 2025" },
  { id:"243719", client:"ASF P", lender:"Macquarie", balance:514189.34, trail:116.23, trailEx:105.66, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"22 Aug 2024", invoiceDate:"18 Aug 2025" },
  { id:"268906", client:"ASF P", lender:"Macquarie", balance:747369.06, trail:168.93, trailEx:153.57, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"22 Aug 2024", invoiceDate:"18 Aug 2025" },
  { id:"294956", client:"ASF P", lender:"Macquarie", balance:514189.34, trail:116.23, trailEx:105.66, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"22 Aug 2024", invoiceDate:"18 Aug 2025" },
  { id:"190084144", client:"Dixon", lender:"NAB Broker", balance:0.0, trail:275.35, trailEx:250.32, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"19 Apr 2022", invoiceDate:"18 Aug 2025" },
  { id:"335111415", client:"Daibert", lender:"NAB Broker", balance:0.0, trail:35.49, trailEx:32.26, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"18 Jan 2024", invoiceDate:"18 Aug 2025" },
  { id:"749856476", client:"Dixon", lender:"NAB Broker", balance:0.0, trail:221.74, trailEx:201.58, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"22 Nov 2024", invoiceDate:"18 Aug 2025" },
  { id:"903127969", client:"Berreto", lender:"NAB Broker", balance:0.0, trail:139.89, trailEx:127.17, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"14 Mar 2024", invoiceDate:"18 Aug 2025" },
  { id:"229940287", client:"TND", lender:"NAB", balance:492327.0, trail:80.93, trailEx:73.57, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"26 Apr 2024", invoiceDate:"18 Aug 2025" },
  { id:"586000461", client:"KITA", lender:"NAB", balance:418677.0, trail:68.82, trailEx:62.56, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"19 Jul 2023", invoiceDate:"18 Aug 2025" },
  { id:"870657313", client:"C Al", lender:"NAB", balance:1016824.0, trail:167.15, trailEx:151.95, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"18 Nov 2021", invoiceDate:"18 Aug 2025" },
  { id:"12392314130", client:"Subekti", lender:"Resimac", balance:589870.42, trail:79.99, trailEx:72.72, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"22 Aug 2022", invoiceDate:"18 Aug 2025" },
  { id:"LAI-00088888", client:"Sol", lender:"Shift Financial", balance:1772.2, trail:0.87, trailEx:0.79, change:0, status:"reduced", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"23 Jun 2022", invoiceDate:"18 Aug 2025" },
  { id:"LAI-00089237", client:"Asia P", lender:"Shift Financial", balance:51706.48, trail:26.67, trailEx:24.25, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"24 Jun 2022", invoiceDate:"18 Aug 2025" },
  { id:"LAI-00124387", client:"The T for Roh", lender:"Shift Financial", balance:109896.96, trail:56.47, trailEx:51.34, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"21 Mar 2023", invoiceDate:"18 Aug 2025" },
  { id:"LAI-00124586", client:"The T for Atk", lender:"Shift Financial", balance:27288.94, trail:13.9, trailEx:12.63, change:0, status:"reduced", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"15 Mar 2023", invoiceDate:"18 Aug 2025" },
  { id:"LAI-00125739", client:"BB N", lender:"Shift Financial", balance:162461.3, trail:83.44, trailEx:75.86, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"23 Mar 2023", invoiceDate:"18 Aug 2025" },
  { id:"LAI-00126890", client:"Proj E", lender:"Shift Financial", balance:126749.0, trail:31.22, trailEx:28.39, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"06 Apr 2023", invoiceDate:"18 Aug 2025" },
  { id:"LAI-00134191", client:"Oce", lender:"Shift Financial", balance:478883.9, trail:245.92, trailEx:223.56, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"10 May 2023", invoiceDate:"18 Aug 2025" },
  { id:"LAI-00162467", client:"Proj D", lender:"Shift Financial", balance:155668.1, trail:47.99, trailEx:43.63, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"20 Oct 2023", invoiceDate:"18 Aug 2025" },
  { id:"LAI-00203138", client:"Nept", lender:"Shift Financial", balance:192818.28, trail:59.44, trailEx:54.04, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"21 May 2024", invoiceDate:"18 Aug 2025" },
  { id:"LAI-00209485", client:"T B", lender:"Shift Financial", balance:44982.42, trail:13.91, trailEx:12.65, change:0, status:"reduced", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"27 Jun 2024", invoiceDate:"18 Aug 2025" },
  { id:"LAI-00210095", client:"Proj", lender:"Shift Financial", balance:80175.24, trail:2.64, trailEx:2.4, change:0, status:"reduced", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"19 Jun 2024", invoiceDate:"18 Aug 2025" },
  { id:"LAI-00241693", client:"Bps", lender:"Shift Financial", balance:129072.62, trail:39.76, trailEx:36.15, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"19 Nov 2024", invoiceDate:"18 Aug 2025" },
  { id:"TB2088444242", client:"BOON", lender:"Westpac Business/Commercial", balance:632923.0, trail:57.22, trailEx:52.02, change:0, status:"active", month:"Jun 2025", rctiStart:"01 Jun 2025", rctiEnd:"30 Jun 2025", settleDate:"16 Jul 2021", invoiceDate:"18 Aug 2025" },
  { id:"324949072", client:"Foo", lender:"AMP", balance:353323.66, trail:56.11, trailEx:51.01, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"14 Feb 2023", invoiceDate:"16 Sep 2025" },
  { id:"735258176", client:"RA", lender:"ANZ/Business", balance:120000.0, trail:20.38, trailEx:18.53, change:0, status:"reduced", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"12 Nov 2024", invoiceDate:"16 Sep 2025" },
  { id:"201377001", client:"Rub", lender:"Bluestone", balance:489740.67, trail:67.34, trailEx:61.22, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"25 Mar 2022", invoiceDate:"16 Sep 2025" },
  { id:"202075501", client:"Trace", lender:"Bluestone", balance:590531.54, trail:81.2, trailEx:73.82, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"08 Sep 2023", invoiceDate:"16 Sep 2025" },
  { id:"406188049", client:"Mrs AN", lender:"La Trobe", balance:487375.8, trail:113.62, trailEx:103.29, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"20 Feb 2023", invoiceDate:"16 Sep 2025" },
  { id:"172220", client:"ASF P", lender:"Macquarie", balance:510859.59, trail:119.32, trailEx:108.47, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Sep 2025" },
  { id:"243719", client:"ASF P", lender:"Macquarie", balance:510859.59, trail:119.32, trailEx:108.47, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Sep 2025" },
  { id:"268906", client:"ASF P", lender:"Macquarie", balance:741264.52, trail:173.13, trailEx:157.39, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Sep 2025" },
  { id:"294956", client:"ASF P", lender:"Macquarie", balance:510859.59, trail:119.32, trailEx:108.47, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Sep 2025" },
  { id:"190084144", client:"Dixon", lender:"NAB Broker", balance:0.0, trail:284.17, trailEx:258.34, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"19 Apr 2022", invoiceDate:"16 Sep 2025" },
  { id:"335111415", client:"Daibert", lender:"NAB Broker", balance:0.0, trail:36.34, trailEx:33.04, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"18 Jan 2024", invoiceDate:"16 Sep 2025" },
  { id:"749856476", client:"Dixon", lender:"NAB Broker", balance:0.0, trail:228.88, trailEx:208.07, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"22 Nov 2024", invoiceDate:"16 Sep 2025" },
  { id:"903127969", client:"Berreto", lender:"NAB Broker", balance:0.0, trail:144.4, trailEx:131.27, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"14 Mar 2024", invoiceDate:"16 Sep 2025" },
  { id:"229940287", client:"TND", lender:"NAB", balance:474636.0, trail:80.62, trailEx:73.29, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"26 Apr 2024", invoiceDate:"16 Sep 2025" },
  { id:"586000461", client:"KITA", lender:"NAB", balance:418177.0, trail:71.03, trailEx:64.57, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"19 Jul 2023", invoiceDate:"16 Sep 2025" },
  { id:"870657313", client:"C Al", lender:"NAB", balance:1012053.0, trail:171.91, trailEx:156.28, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"18 Nov 2021", invoiceDate:"16 Sep 2025" },
  { id:"12392314130", client:"Subekti", lender:"Resimac", balance:588573.78, trail:82.48, trailEx:74.98, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"22 Aug 2022", invoiceDate:"16 Sep 2025" },
  { id:"100212276790000", client:"Jon", lender:"ST George", balance:312899.06, trail:0.0, trailEx:0.0, change:0, status:"missing", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"14 Dec 2021", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00088888", client:"Sol", lender:"Shift Financial", balance:1415.36, trail:0.31, trailEx:0.28, change:0, status:"reduced", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"23 Jun 2022", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00089237", client:"Asia P", lender:"Shift Financial", balance:25771.62, trail:5.58, trailEx:5.07, change:0, status:"reduced", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"24 Jun 2022", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00124387", client:"The T for Roh", lender:"Shift Financial", balance:47792.71, trail:10.13, trailEx:9.21, change:0, status:"reduced", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"21 Mar 2023", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00124586", client:"The T for Atk", lender:"Shift Financial", balance:13414.72, trail:2.79, trailEx:2.54, change:0, status:"reduced", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"15 Mar 2023", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00125739", client:"BB N", lender:"Shift Financial", balance:80123.69, trail:17.02, trailEx:15.47, change:0, status:"reduced", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"23 Mar 2023", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00126890", client:"Proj E", lender:"Shift Financial", balance:100870.66, trail:8.55, trailEx:7.77, change:0, status:"reduced", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"06 Apr 2023", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00134191", client:"Oce", lender:"Shift Financial", balance:236251.24, trail:50.22, trailEx:45.65, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"10 May 2023", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00162467", client:"Proj D", lender:"Shift Financial", balance:73079.15, trail:15.48, trailEx:14.07, change:0, status:"reduced", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"20 Oct 2023", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00203138", client:"Nept", lender:"Shift Financial", balance:95053.83, trail:20.15, trailEx:18.32, change:0, status:"reduced", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"21 May 2024", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00209485", client:"T B", lender:"Shift Financial", balance:22883.91, trail:4.96, trailEx:4.51, change:0, status:"reduced", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"27 Jun 2024", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00241693", client:"Bps", lender:"Shift Financial", balance:63462.56, trail:13.46, trailEx:12.24, change:0, status:"reduced", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"19 Nov 2024", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00295325", client:"Great E", lender:"Shift Financial", balance:1001.13, trail:0.0, trailEx:0.0, change:0, status:"missing", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"10 Jul 2025", invoiceDate:"16 Sep 2025" },
  { id:"LAI-00295326", client:"Great M", lender:"Shift Financial", balance:493.1, trail:0.0, trailEx:0.0, change:0, status:"missing", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"10 Jul 2025", invoiceDate:"16 Sep 2025" },
  { id:"TB2088444242", client:"BOON", lender:"Westpac Business/Commercial", balance:630358.0, trail:58.89, trailEx:53.54, change:0, status:"active", month:"Jul 2025", rctiStart:"01 Jul 2025", rctiEnd:"31 Jul 2025", settleDate:"16 Jul 2021", invoiceDate:"16 Sep 2025" },
  { id:"324949072", client:"Foo", lender:"AMP", balance:348561.17, trail:55.36, trailEx:50.33, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"14 Feb 2023", invoiceDate:"16 Oct 2025" },
  { id:"735258176", client:"RA", lender:"ANZ/Business", balance:119782.28, trail:20.35, trailEx:18.5, change:0, status:"reduced", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"12 Nov 2024", invoiceDate:"16 Oct 2025" },
  { id:"201377001", client:"Rub", lender:"Bluestone", balance:489399.7, trail:67.29, trailEx:61.17, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"25 Mar 2022", invoiceDate:"16 Oct 2025" },
  { id:"202075501", client:"Trace", lender:"Bluestone", balance:594766.78, trail:81.78, trailEx:74.35, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"08 Sep 2023", invoiceDate:"16 Oct 2025" },
  { id:"406188049", client:"Mrs AN", lender:"La Trobe", balance:490684.81, trail:0.0, trailEx:0.0, change:0, status:"missing", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"20 Feb 2023", invoiceDate:"16 Oct 2025" },
  { id:"172220", client:"ASF P", lender:"Macquarie", balance:507311.21, trail:118.49, trailEx:107.72, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Oct 2025" },
  { id:"243719", client:"ASF P", lender:"Macquarie", balance:507311.21, trail:118.49, trailEx:107.72, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Oct 2025" },
  { id:"268906", client:"ASF P", lender:"Macquarie", balance:734759.14, trail:171.61, trailEx:156.01, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Oct 2025" },
  { id:"294956", client:"ASF P", lender:"Macquarie", balance:507311.21, trail:118.49, trailEx:107.72, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"22 Aug 2024", invoiceDate:"16 Oct 2025" },
  { id:"190084144", client:"Dixon", lender:"NAB Broker", balance:1214656.41, trail:283.7, trailEx:257.91, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"19 Apr 2022", invoiceDate:"16 Oct 2025" },
  { id:"335111415", client:"Daibert", lender:"NAB Broker", balance:243166.1, trail:34.08, trailEx:30.98, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"18 Jan 2024", invoiceDate:"16 Oct 2025" },
  { id:"749856476", client:"Dixon", lender:"NAB Broker", balance:979577.11, trail:228.79, trailEx:207.99, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"22 Nov 2024", invoiceDate:"16 Oct 2025" },
  { id:"903127969", client:"Berreto", lender:"NAB Broker", balance:1028796.2, trail:144.18, trailEx:131.07, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"14 Mar 2024", invoiceDate:"16 Oct 2025" },
  { id:"229940287", client:"TND", lender:"NAB", balance:470598.0, trail:79.94, trailEx:72.67, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"26 Apr 2024", invoiceDate:"16 Oct 2025" },
  { id:"586000461", client:"KITA", lender:"NAB", balance:417536.0, trail:70.92, trailEx:64.47, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"19 Jul 2023", invoiceDate:"16 Oct 2025" },
  { id:"870657313", client:"C Al", lender:"NAB", balance:1016513.0, trail:172.67, trailEx:156.97, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"18 Nov 2021", invoiceDate:"16 Oct 2025" },
  { id:"12392314130", client:"Subekti", lender:"Resimac", balance:588225.33, trail:82.43, trailEx:74.94, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"22 Aug 2022", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00088888", client:"Sol", lender:"Shift Financial", balance:2779.2, trail:1.0, trailEx:0.91, change:0, status:"reduced", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"23 Jun 2022", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00089237", client:"Asia P", lender:"Shift Financial", balance:50758.98, trail:26.8, trailEx:24.36, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"24 Jun 2022", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00124387", client:"The T for Roh", lender:"Shift Financial", balance:132511.28, trail:54.44, trailEx:49.49, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"21 Mar 2023", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00124586", client:"The T for Atk", lender:"Shift Financial", balance:26357.26, trail:13.96, trailEx:12.69, change:0, status:"reduced", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"15 Mar 2023", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00125739", client:"BB N", lender:"Shift Financial", balance:158005.28, trail:83.86, trailEx:76.24, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"23 Mar 2023", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00126890", client:"Proj E", lender:"Shift Financial", balance:246481.06, trail:62.89, trailEx:57.17, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"06 Apr 2023", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00134191", client:"Oce", lender:"Shift Financial", balance:465933.82, trail:247.31, trailEx:224.83, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"10 May 2023", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00162467", client:"Proj D", lender:"Shift Financial", balance:181090.42, trail:57.68, trailEx:52.43, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"20 Oct 2023", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00203138", client:"Nept", lender:"Shift Financial", balance:187355.44, trail:59.67, trailEx:54.24, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"21 May 2024", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00209485", client:"T B", lender:"Shift Financial", balance:54160.46, trail:17.26, trailEx:15.69, change:0, status:"reduced", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"27 Jun 2024", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00210095", client:"Proj", lender:"Shift Financial", balance:398888.7, trail:13.1, trailEx:11.91, change:0, status:"reduced", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"19 Jun 2024", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00241693", client:"Bps", lender:"Shift Financial", balance:124748.1, trail:39.78, trailEx:36.16, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"19 Nov 2024", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00295325", client:"Great E", lender:"Shift Financial", balance:46887.94, trail:11.81, trailEx:10.74, change:0, status:"reduced", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"10 Jul 2025", invoiceDate:"16 Oct 2025" },
  { id:"LAI-00295326", client:"Great M", lender:"Shift Financial", balance:972.94, trail:0.31, trailEx:0.28, change:0, status:"reduced", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"10 Jul 2025", invoiceDate:"16 Oct 2025" },
  { id:"TB2088444242", client:"BOON", lender:"Westpac Business/Commercial", balance:633555.0, trail:59.19, trailEx:53.81, change:0, status:"active", month:"Aug 2025", rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025", settleDate:"16 Jul 2021", invoiceDate:"16 Oct 2025" }
];

// Month picker data — each month has its own KPI snapshot
const MONTH_OPTIONS = [
  "Sep 2024", "Oct 2024", "Nov 2024", "Dec 2024", "Jan 2025", "Feb 2025", "Mar 2025", "Apr 2025", "May 2025", "Jun 2025", "Jul 2025", "Aug 2025"
];

let MONTH_DATA = {
  "Sep 2024": { trail:0, prev:0, loans:0, health:0, alerts:0 },
  "Oct 2024": { trail:0, prev:0, loans:0, health:0, alerts:0 },
  "Nov 2024": { trail:0, prev:0, loans:0, health:0, alerts:0 },
  "Dec 2024": { trail:0, prev:0, loans:0, health:0, alerts:0 },
  "Jan 2025": { trail:0, prev:0, loans:0, health:0, alerts:0 },
  "Feb 2025": { trail:2123.81, prev:0, loans:28, health:62, alerts:1 },
  "Mar 2025": { trail:2395.73, prev:2123.81, loans:30, health:62, alerts:1 },
  "Apr 2025": { trail:2459.85, prev:2395.73, loans:29, health:62, alerts:1 },
  "May 2025": { trail:2639.17, prev:2459.85, loans:30, health:62, alerts:1 },
  "Jun 2025": { trail:2596.45, prev:2639.17, loans:30, health:62, alerts:1 },
  "Jul 2025": { trail:2177.11, prev:2596.45, loans:32, health:62, alerts:1 },
  "Aug 2025": { trail:2597.63, prev:2177.11, loans:32, health:62, alerts:5 }
};

let MOM_CHANGES = [0, 0, 0, 0, 0];

// ─────────────────────────────────────────────
// HELPERS
// ─────────────────────────────────────────────
const dollar    = (n) => n == null ? "—" : `$${Math.abs(n).toLocaleString()}`;
const fmtTrail  = (n) => `$${n.toLocaleString()}`;
const sevColor  = (s) => s === "high" ? T.red : s === "medium" ? T.gold : T.green;
const priConfig = {
  critical: { color:T.red,   bg:"#FEF2F2", border:"#FECACA" },
  warning:  { color:T.gold,  bg:"#FFFBEB", border:"#FDE68A" },
  positive: { color:T.green, bg:"#ECFDF5", border:"#A7F3D0" },
};

// ─────────────────────────────────────────────
// SHARED UI
// ─────────────────────────────────────────────
const Card = ({ children, style = {} }) => (
  <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:12, padding:"20px 24px", ...style }}>
    {children}
  </div>
);

const ChartTip = ({ active, payload, label }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background:"#fff", border:"1px solid rgba(0,0,0,0.1)", borderRadius:8, padding:"10px 14px", fontSize:12, boxShadow:"0 4px 12px rgba(0,0,0,0.08)" }}>
      <div style={{ color:T.muted, marginBottom:4, fontWeight:600 }}>{label}</div>
      {payload.map((p, i) => (
        <div key={i} style={{ display:"flex", gap:8, alignItems:"center", marginTop:3 }}>
          <div style={{ width:7, height:7, borderRadius:"50%", background:p.color }}/>
          <span style={{ color:T.muted }}>{p.name}:</span>
          <span style={{ fontWeight:600, color:T.text }}>{p.name === "loans" ? p.value : `$${p.value.toLocaleString()}`}</span>
        </div>
      ))}
    </div>
  );
};

const StatusPill = ({ status }) => {
  const conf = {
    active:  { bg:"#ECFDF5", c:"#059669", l:"Active"  },
    reduced: { bg:"#FFFBEB", c:"#D97706", l:"Reduced" },
    missing: { bg:"#FEF2F2", c:"#DC2626", l:"Missing" },
  };
  const s = conf[status] || conf.active;
  return <span style={{ background:s.bg, color:s.c, padding:"2px 9px", borderRadius:20, fontSize:11, fontWeight:600 }}>{s.l}</span>;
};

const SevBadge = ({ sev }) => (
  <span style={{ background: sev==="high" ? "#FEF2F2" : sev==="medium" ? "#FFFBEB" : "#ECFDF5", color:sevColor(sev), padding:"2px 8px", borderRadius:20, fontSize:10, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.04em" }}>
    {sev}
  </span>
);

// ─────────────────────────────────────────────
// KPI CARD
// ─────────────────────────────────────────────
const KPICard = ({ label, value, sub, sub2, trend, trend2, icon, accent, delay = 0 }) => (
  <div style={{ flex:1, minWidth:0, background:T.surface, border:`1px solid ${T.border}`, borderRadius:12, padding:"20px 22px", position:"relative", overflow:"hidden", animation:`fadeUp 0.45s ease ${delay}s both`, boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
    <div style={{ position:"absolute", top:-20, right:-20, width:80, height:80, borderRadius:"50%", background:`radial-gradient(circle, ${accent}18 0%, transparent 70%)`, pointerEvents:"none" }}/>
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:14 }}>
      <span style={{ fontSize:11, color:T.muted, fontWeight:500, letterSpacing:"0.06em", textTransform:"uppercase" }}>{label}</span>
      <div style={{ background:`${accent}18`, borderRadius:8, padding:7, color:accent, display:"flex", flexShrink:0 }}>{icon}</div>
    </div>
    <div style={{ fontSize:26, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif", letterSpacing:"-0.02em", lineHeight:1.1 }}>{value}</div>
    {sub && (
      <div style={{ marginTop:7, fontSize:12, color: trend==="up" ? T.green : trend==="down" ? T.red : T.muted, display:"flex", alignItems:"center", gap:4, fontWeight:500 }}>
        {trend==="up"   && <ArrowUpRight size={13}/>}
        {trend==="down" && <ArrowDownRight size={13}/>}
        {sub}
      </div>
    )}
    {sub2 && (
      <div style={{ marginTop:3, fontSize:11, color: trend2==="up" ? T.green : trend2==="down" ? T.red : T.muted, display:"flex", alignItems:"center", gap:4, fontWeight:500, opacity:0.85 }}>
        <span style={{ fontSize:10 }}>⚖️</span>
        {sub2}
      </div>
    )}
  </div>
);

// ─────────────────────────────────────────────
// HEALTH GAUGE
// ─────────────────────────────────────────────
const HealthGauge = ({ score }) => (
  <div style={{ width:130, height:130, position:"relative", flexShrink:0 }}>
    <PieChart width={130} height={130}>
      <Pie data={[{ value:score },{ value:100 - score }]} dataKey="value" cx={65} cy={65}
           innerRadius={45} outerRadius={60} startAngle={220} endAngle={-40} paddingAngle={0} strokeWidth={0}>
        <Cell fill={T.gold}/>
        <Cell fill="#F1F5F9"/>
      </Pie>
    </PieChart>
    <div style={{ position:"absolute", inset:0, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", pointerEvents:"none" }}>
      <div style={{ fontSize:26, fontWeight:700, color:T.gold, fontFamily:"Sora,sans-serif", lineHeight:1 }}>{score}</div>
      <div style={{ fontSize:9, color:T.muted, marginTop:3, letterSpacing:"0.1em", textTransform:"uppercase" }}>GOOD</div>
    </div>
  </div>
);

// ─────────────────────────────────────────────
// UPLOAD MODAL
// ─────────────────────────────────────────────
const AGGREGATORS = ["AFG", "Connective", "Finsure", "SFG", "Choice", "FAST"];
const UPLOAD_MSGS = [
  "Reading file structure…",
  "Extracting loan accounts…",
  "Identifying lenders…",
  "Calculating trail amounts…",
  "Detecting anomalies…",
  "Generating AI insights…",
  "Finalising analysis…",
];

const UploadModal = ({ onClose, onDataLoaded }) => {
  const [step,       setStep]       = useState("select");
  const [aggregator, setAggregator] = useState("AFG");
  const [dragOver,   setDragOver]   = useState(false);
  const [parsedData, setParsedData] = useState(null);
  const [parseError, setParseError] = useState(null);
  const [fileName,   setFileName]   = useState(null);
  const fileInputRef = useRef(null);

  const AGGREGATORS = ["AFG","Connective","Finsure","SFG","Choice","FAST"];
  const COL_LABELS  = { loan:"Loan ID", client:"Client", lender:"Lender", balance:"Balance", trail:"Trail $", month:"Month", status:"Status" };

  // ── Smart CSV parser ────────────────────────────────────────────────────────
  const parseCSV = (text) => {
    const lines = text.replace(/\r\n/g,"\n").replace(/\r/g,"\n").trim().split("\n");
    if (lines.length < 2) return { error:"File has fewer than 2 rows — nothing to parse." };

    // Detect delimiter
    const sample = lines.slice(0,3).join("\n");
    const delim  = (sample.match(/\t/g)||[]).length > (sample.match(/,/g)||[]).length ? "\t"
                 : (sample.match(/;/g)||[]).length > (sample.match(/,/g)||[]).length ? ";" : ",";

    const splitRow = (row) => {
      const result = []; let cur = ""; let inQ = false;
      for (let ch of row) {
        if (ch === '"') inQ = !inQ;
        else if (ch === delim && !inQ) { result.push(cur.trim()); cur = ""; }
        else cur += ch;
      }
      result.push(cur.trim());
      return result;
    };

    const allRows = lines.map(splitRow).filter(r => r.some(c => c));

    // Find header row — first row that has ≥2 non-numeric non-empty cells
    let hdrIdx = 0;
    for (let i = 0; i < Math.min(6, allRows.length); i++) {
      const textCells = allRows[i].filter(c => c && isNaN(c.replace(/[$,% ]/g,"")) && c.length > 1);
      if (textCells.length >= 2) { hdrIdx = i; break; }
    }
    const headers  = allRows[hdrIdx].map(h => h.toLowerCase().replace(/['"]/g,"").trim());
    const dataRows = allRows.slice(hdrIdx + 1).filter(r => r.some(c => c));
    if (dataRows.length === 0) return { error:"No data rows found below the header row." };

    // Column detection
    const findCol = (...pats) => {
      for (const p of pats) {
        const i = headers.findIndex(h => h.includes(p.toLowerCase()));
        if (i >= 0) return i;
      }
      return -1;
    };
    const cols = {
      loan:    findCol("loan id","account id","loan no","account no","loan number","account number","loan ref","account ref","reference"),
      client:  findCol("client","borrower","customer","applicant","member","owner","name"),
      lender:  findCol("lender","bank","provider","institution","lender name","financier"),
      balance: findCol("balance","outstanding","loan balance","loan amount","principal","current balance","outstanding balance","limit"),
      trail:   findCol("trail income","trail commission","trail amount","trail","commission amount","gross trail","net trail","income","payment","amount","comm"),
      month:   findCol("month","period","statement month","report month","date","payment date","settlement date"),
      status:  findCol("status","account status","loan status","flag"),
    };

    const parseMoney = v => !v ? 0 : parseFloat(v.toString().replace(/[$,\s%]/g,"")) || 0;

    const loans    = [];
    const lenderMap = {};
    let totalTrail = 0;

    dataRows.forEach((row, idx) => {
      const lender  = cols.lender  >= 0 ? (row[cols.lender]  || "").trim() : "Unknown";
      const trail   = cols.trail   >= 0 ? parseMoney(row[cols.trail])  : 0;
      const balance = cols.balance >= 0 ? parseMoney(row[cols.balance]) : 0;
      const loanId  = cols.loan    >= 0 ? (row[cols.loan]    || `L-${idx+1}`).trim() : `L-${idx+1}`;
      const client  = cols.client  >= 0 ? (row[cols.client]  || "—").trim() : "—";
      const rawSt   = cols.status  >= 0 ? (row[cols.status]  || "").toLowerCase() : "";
      const status  = rawSt.includes("miss") || rawSt.includes("absent") || rawSt.includes("nil") ? "missing"
                    : rawSt.includes("reduc") || rawSt.includes("part") ? "reduced" : "active";

      if (trail > 0 || balance > 0) {
        loans.push({ id:loanId, client, lender, balance:Math.round(balance), trail:Math.round(trail*100)/100, change:0, status });
        if (lender && lender !== "Unknown") {
          lenderMap[lender] = lenderMap[lender] || { trail:0, loans:0 };
          lenderMap[lender].trail  += trail;
          lenderMap[lender].loans  += 1;
        }
        totalTrail += trail;
      }
    });

    if (loans.length === 0) return { error:`No valid records found. Detected columns: ${headers.slice(0,6).join(", ")}.\n\nMake sure your CSV contains numeric values in the Trail/Balance columns.` };

    const palette    = ["#F59E0B","#06B6D4","#3B82F6","#8B5CF6","#F97316","#10B981","#94A3B8"];
    const lendersArr = Object.entries(lenderMap)
      .sort((a,b) => b[1].trail - a[1].trail)
      .map(([name, d], i) => ({ name, trail:Math.round(d.trail), loans:d.loans,
        pct: totalTrail > 0 ? +(d.trail/totalTrail*100).toFixed(1) : 0,
        color: palette[i % palette.length] }));

    // Detect month from data
    let detectedMonth = MONTH_OPTIONS[MONTH_OPTIONS.length - 1];
    if (cols.month >= 0) {
      const monthVals = dataRows.map(r => r[cols.month]).filter(Boolean);
      if (monthVals.length) {
        const d = new Date(monthVals[0]);
        if (!isNaN(d)) {
          const mn = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
          const candidate = `${mn[d.getMonth()]} ${d.getFullYear()}`;
          if (MONTH_OPTIONS.includes(candidate)) detectedMonth = candidate;
        }
      }
    }

    const colsFound = Object.entries(cols).filter(([,v]) => v >= 0).map(([k]) => k);

    return {
      loans, lenders: lendersArr,
      totalTrail: Math.round(totalTrail), totalLoans: loans.length,
      lendersCount: lendersArr.length, detectedMonth,
      colsFound, rowCount: dataRows.length,
    };
  };

  const handleFile = (file) => {
    if (!file) return;
    setFileName(file.name);
    setParseError(null);
    setStep("parsing");
    const reader = new FileReader();
    reader.onload = (e) => {
      const result = parseCSV(e.target.result);
      if (result.error) { setParseError(result.error); setStep("error"); }
      else              { setParsedData(result);         setStep("preview"); }
    };
    reader.onerror = () => { setParseError("Could not read the file."); setStep("error"); };
    reader.readAsText(file);
  };

  const handleDrop = (e) => {
    e.preventDefault(); setDragOver(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  const handleLoad = () => {
    if (!parsedData || !onDataLoaded) return;
    onDataLoaded(parsedData);
    onClose();
  };

  const BG = "rgba(15,23,42,0.5)";
  const panelStyle = { background:"#fff", borderRadius:16, width:560, maxWidth:"calc(100% - 32px)",
    padding:"28px 32px", boxShadow:"0 24px 60px rgba(0,0,0,0.22)", position:"relative" };

  return (
    <div style={{ position:"absolute", inset:0, background:BG, zIndex:200, display:"flex", alignItems:"center", justifyContent:"center" }}
         onClick={["parsing"].includes(step) ? undefined : onClose}>
      <div style={panelStyle} onClick={e => e.stopPropagation()}>
        <input ref={fileInputRef} type="file" accept=".csv,.xls,.xlsx,.txt"
               style={{ display:"none" }} onChange={e => handleFile(e.target.files?.[0])} />

        {/* Close button (not during parsing) */}
        {step !== "parsing" && (
          <button onClick={onClose} style={{ position:"absolute", top:16, right:16, background:"transparent", border:"none", cursor:"pointer", color:T.muted, padding:4 }}>
            <X size={18}/>
          </button>
        )}

        {/* ── SELECT ── */}
        {step === "select" && (
          <>
            <div style={{ marginBottom:22 }}>
              <div style={{ fontSize:17, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>Upload Trail Report</div>
              <div style={{ fontSize:12, color:T.muted, marginTop:4 }}>CSV files from any aggregator. The parser auto-detects column names.</div>
            </div>

            <div style={{ marginBottom:16 }}>
              <div style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8 }}>Aggregator</div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
                {AGGREGATORS.map(a => (
                  <button key={a} onClick={() => setAggregator(a)}
                    style={{ padding:"6px 14px", borderRadius:20, fontSize:12, fontWeight:600, border:`2px solid ${aggregator===a ? T.teal : T.border}`,
                      background: aggregator===a ? `${T.teal}12` : T.bg, color: aggregator===a ? T.teal : T.muted, cursor:"pointer" }}>
                    {a}
                  </button>
                ))}
              </div>
            </div>

            <div onDrop={handleDrop} onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                 onDragLeave={() => setDragOver(false)}
                 style={{ border:`2px dashed ${dragOver ? T.teal : T.border}`, borderRadius:12, padding:"32px 20px",
                   textAlign:"center", background: dragOver ? `${T.teal}06` : T.bg, cursor:"pointer", transition:"all 0.15s",
                   marginBottom:16 }}
                 onClick={() => fileInputRef.current?.click()}>
              <Upload size={28} color={T.teal} style={{ marginBottom:10 }}/>
              <div style={{ fontSize:14, fontWeight:600, color:T.text, marginBottom:4 }}>Drop your CSV file here</div>
              <div style={{ fontSize:12, color:T.muted }}>or click to browse your computer</div>
              <div style={{ marginTop:12, fontSize:11, color:T.dim }}>Supports .csv, .xls, .xlsx, .txt · Any aggregator format</div>
            </div>

            <div style={{ padding:"12px 16px", background:"#EFF6FF", borderRadius:10, border:"1px solid #BFDBFE", fontSize:12, color:"#1D4ED8", lineHeight:1.6 }}>
              <strong>💡 Tip:</strong> Export your monthly trail report from your aggregator portal as CSV, then upload it here. The system will automatically detect Loan ID, Lender, Trail Amount and other columns.
            </div>
          </>
        )}

        {/* ── PARSING ── */}
        {step === "parsing" && (
          <div style={{ textAlign:"center", padding:"40px 0" }}>
            <div style={{ width:44, height:44, borderRadius:"50%", border:`3px solid ${T.teal}30`, borderTopColor:T.teal,
              animation:"spin 0.8s linear infinite", margin:"0 auto 20px" }}/>
            <div style={{ fontSize:15, fontWeight:600, color:T.text, marginBottom:6 }}>Parsing {fileName}…</div>
            <div style={{ fontSize:12, color:T.muted }}>Auto-detecting column names and extracting loan data</div>
          </div>
        )}

        {/* ── PREVIEW ── */}
        {step === "preview" && parsedData && (
          <>
            <div style={{ marginBottom:20 }}>
              <div style={{ fontSize:17, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif", marginBottom:4 }}>Review Detected Data</div>
              <div style={{ fontSize:12, color:T.muted }}>Confirm before loading into your dashboard</div>
            </div>

            {/* Summary tiles */}
            <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:12, marginBottom:18 }}>
              {[
                { label:"Total Trail",    value:`$${parsedData.totalTrail.toLocaleString()}`, color:T.teal },
                { label:"Loan Accounts",  value:parsedData.totalLoans.toLocaleString(),        color:T.blue },
                { label:"Lenders Found",  value:parsedData.lendersCount,                       color:T.purple },
              ].map((t,i) => (
                <div key={i} style={{ background:T.bg, borderRadius:10, padding:"14px 16px", textAlign:"center" }}>
                  <div style={{ fontSize:20, fontWeight:700, color:t.color, fontFamily:"Sora,sans-serif" }}>{t.value}</div>
                  <div style={{ fontSize:11, color:T.muted, marginTop:3 }}>{t.label}</div>
                </div>
              ))}
            </div>

            {/* Columns detected */}
            <div style={{ marginBottom:14 }}>
              <div style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8 }}>Columns Detected</div>
              <div style={{ display:"flex", flexWrap:"wrap", gap:7 }}>
                {Object.entries(COL_LABELS).map(([key, label]) => {
                  const found = parsedData.colsFound.includes(key);
                  return (
                    <div key={key} style={{ display:"flex", alignItems:"center", gap:5, padding:"4px 10px", borderRadius:20,
                      background: found ? "#ECFDF5" : "#F8FAFC", border:`1px solid ${found ? "#A7F3D0" : T.border}`, fontSize:11,
                      color: found ? T.green : T.dim, fontWeight:600 }}>
                      {found ? <Check size={11}/> : <X size={11}/>} {label}
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Lender breakdown */}
            {parsedData.lenders.length > 0 && (
              <div style={{ marginBottom:18, background:T.bg, borderRadius:10, padding:"12px 14px" }}>
                <div style={{ fontSize:11, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:8 }}>Lender Breakdown</div>
                {parsedData.lenders.slice(0,5).map((l, i) => (
                  <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"5px 0",
                    borderBottom: i < Math.min(parsedData.lenders.length, 5) - 1 ? `1px solid ${T.border}` : "none" }}>
                    <div style={{ display:"flex", alignItems:"center", gap:8 }}>
                      <div style={{ width:8, height:8, borderRadius:"50%", background:l.color }}/>
                      <span style={{ fontSize:12, color:T.text, fontWeight:500 }}>{l.name}</span>
                      <span style={{ fontSize:11, color:T.muted }}>{l.loans} loans</span>
                    </div>
                    <div style={{ textAlign:"right" }}>
                      <span style={{ fontSize:12, fontWeight:700, color:T.text }}>${l.trail.toLocaleString()}</span>
                      <span style={{ fontSize:11, color:T.muted, marginLeft:6 }}>{l.pct}%</span>
                    </div>
                  </div>
                ))}
                {parsedData.lenders.length > 5 && <div style={{ fontSize:11, color:T.muted, marginTop:6 }}>+ {parsedData.lenders.length - 5} more lenders</div>}
              </div>
            )}

            <div style={{ display:"flex", gap:10 }}>
              <button onClick={() => setStep("select")}
                style={{ flex:1, padding:"10px", borderRadius:8, border:`1px solid ${T.border}`, background:T.bg, color:T.muted, fontSize:13, fontWeight:600, cursor:"pointer" }}>
                ← Re-upload
              </button>
              <button onClick={handleLoad}
                style={{ flex:2, padding:"10px", borderRadius:8, border:"none", background:T.teal, color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer" }}>
                ✓ Load into Dashboard
              </button>
            </div>
          </>
        )}

        {/* ── ERROR ── */}
        {step === "error" && (
          <>
            <div style={{ textAlign:"center", padding:"20px 0 16px" }}>
              <div style={{ fontSize:32, marginBottom:10 }}>⚠️</div>
              <div style={{ fontSize:16, fontWeight:700, color:T.text, marginBottom:8 }}>Couldn't Parse File</div>
              <div style={{ fontSize:13, color:T.muted, lineHeight:1.6, whiteSpace:"pre-wrap", textAlign:"left", background:T.bg, borderRadius:10, padding:"14px", marginBottom:20 }}>{parseError}</div>
            </div>
            <div style={{ display:"flex", gap:10 }}>
              <button onClick={onClose} style={{ flex:1, padding:"10px", borderRadius:8, border:`1px solid ${T.border}`, background:T.bg, color:T.muted, fontSize:13, fontWeight:600, cursor:"pointer" }}>Cancel</button>
              <button onClick={() => { setStep("select"); setParseError(null); }}
                style={{ flex:2, padding:"10px", borderRadius:8, border:"none", background:T.teal, color:"#fff", fontSize:13, fontWeight:700, cursor:"pointer" }}>
                Try Another File
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const NotificationsPanel = ({ readIds, onMarkRead, onMarkAllRead, onClose, onNavigate }) => (
  <>
    <div style={{ position:"absolute", inset:0, zIndex:150 }} onClick={onClose}/>
    <div style={{ position:"absolute", top:62, right:16, width:370, background:"#fff", borderRadius:14, boxShadow:"0 8px 32px rgba(0,0,0,0.14)", border:`1px solid ${T.border}`, zIndex:160, overflow:"hidden" }}
         onClick={e => e.stopPropagation()}>
      {/* Header */}
      <div style={{ padding:"14px 18px", borderBottom:`1px solid ${T.border}`, display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>Notifications</div>
          {ALERTS.filter(a => !readIds.has(a.id)).length > 0 && (
            <span style={{ background:T.red, color:"#fff", borderRadius:20, fontSize:10, fontWeight:700, padding:"1px 6px" }}>
              {ALERTS.filter(a => !readIds.has(a.id)).length}
            </span>
          )}
        </div>
        <div style={{ display:"flex", gap:10, alignItems:"center" }}>
          <button onClick={onMarkAllRead} style={{ fontSize:11, color:T.teal, background:"transparent", border:"none", cursor:"pointer", fontFamily:"inherit", fontWeight:500 }}>
            Mark all read
          </button>
          <button onClick={onClose} style={{ background:"transparent", border:"none", color:T.muted, cursor:"pointer", padding:2, display:"flex", borderRadius:4 }}>
            <X size={16}/>
          </button>
        </div>
      </div>

      {/* Items */}
      <div style={{ maxHeight:340, overflowY:"auto" }}>
        {ALERTS.map(a => {
          const isRead = readIds.has(a.id);
          return (
            <div key={a.id} onClick={() => onMarkRead(a.id)}
              style={{ padding:"13px 18px", borderBottom:`1px solid ${T.border}`, display:"flex", gap:12, cursor:"pointer", background: isRead ? "#fff" : `${T.teal}05`, transition:"background 0.12s" }}
              onMouseEnter={e => e.currentTarget.style.background = T.surfaceHi}
              onMouseLeave={e => e.currentTarget.style.background = isRead ? "#fff" : `${T.teal}05`}>
              <div style={{ flexShrink:0, marginTop:4 }}>
                {isRead
                  ? <div style={{ width:8, height:8 }}/>
                  : <div style={{ width:8, height:8, borderRadius:"50%", background:T.teal }}/>
                }
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ fontSize:13, fontWeight: isRead ? 400 : 600, color: isRead ? T.muted : T.text, marginBottom:3 }}>{a.title}</div>
                <div style={{ fontSize:11, color:T.muted, lineHeight:"1.5", overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{a.desc}</div>
                <div style={{ fontSize:10, color:T.dim, marginTop:5 }}>
                  <span style={{ background: sevColor(a.sev)=== T.red ? "#FEF2F2" : sevColor(a.sev)===T.gold ? "#FFFBEB" : "#ECFDF5", color:sevColor(a.sev), padding:"1px 6px", borderRadius:10, fontWeight:600, marginRight:6, textTransform:"uppercase" }}>{a.sev}</span>
                  May 2025 · {a.lender}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer */}
      <div style={{ padding:"12px 18px" }}>
        <button onClick={() => { onNavigate("alerts"); onClose(); }}
          style={{ width:"100%", background:T.bg, border:`1px solid ${T.border}`, borderRadius:8, padding:"9px", fontSize:12, color:T.text, cursor:"pointer", fontFamily:"inherit", fontWeight:500 }}>
          View all alerts →
        </button>
      </div>
    </div>
  </>
);

// ─────────────────────────────────────────────
// TOAST
// ─────────────────────────────────────────────
const Toast = ({ message, onClose }) => (
  <div style={{ position:"absolute", bottom:28, left:"50%", transform:"translateX(-50%)", background:"#0F172A", color:"#fff", borderRadius:10, padding:"12px 20px", fontSize:13, fontWeight:500, boxShadow:"0 8px 24px rgba(0,0,0,0.18)", zIndex:300, display:"flex", alignItems:"center", gap:12, whiteSpace:"nowrap", animation:"slideUp 0.3s ease" }}>
  <CheckCircle size={16} color={T.green}/>
  {message}
  <button onClick={onClose} style={{ background:"transparent", border:"none", color:"rgba(255,255,255,0.5)", cursor:"pointer", fontSize:18, lineHeight:1, padding:0, marginLeft:4 }}>×</button>
</div>
);

// ─────────────────────────────────────────────
// DASHBOARD VIEW
// ─────────────────────────────────────────────
// ─────────────────────────────────────────────────────────────────────────────
// LENDER + HEALTH SECTION — computed from real LOANS data
// ─────────────────────────────────────────────────────────────────────────────
const LenderHealthSection = ({ selectedMonth, lenderView, setLenderView }) => {
  const mLoans = LOANS.filter(l => l.month === selectedMonth);
  const RCTI   = ["Feb 2025","Mar 2025","Apr 2025","May 2025","Jun 2025","Jul 2025","Aug 2025"];
  const ci     = RCTI.indexOf(selectedMonth);
  const prevMo = ci > 0 ? RCTI[ci-1] : null;
  const prevL  = prevMo ? LOANS.filter(l => l.month === prevMo) : [];

  const totalTrail = mLoans.reduce((s,l)=>s+l.trail,0);
  const lMap = {};
  mLoans.forEach(l=>{
    if(!lMap[l.lender]) lMap[l.lender]={trail:0,count:0};
    lMap[l.lender].trail+=l.trail; lMap[l.lender].count++;
  });

  const palette = ["#F59E0B","#06B6D4","#3B82F6","#8B5CF6","#F97316","#10B981","#94A3B8","#EC4899","#14B8A6","#64748B","#A78BFA"];
  const chartData = Object.entries(lMap)
    .sort((a,b)=>b[1].trail-a[1].trail)
    .map(([name,d],i)=>({
      name: name.length>14 ? name.slice(0,13)+"…" : name,
      fullName: name,
      trail: Math.round(d.trail*100)/100,
      count: d.count,
      avgTrail: Math.round(d.trail/d.count*100)/100,
      pct: totalTrail>0 ? +(d.trail/totalTrail*100).toFixed(1) : 0,
      color: palette[i%palette.length],
    }));

  const nabTrail     = (lMap["NAB Broker"]?.trail||0)+(lMap["NAB"]?.trail||0);
  const nabPct       = totalTrail>0 ? nabTrail/totalTrail*100 : 0;
  const maxSinglePct = totalTrail>0 ? Math.max(...Object.values(lMap).map(d=>d.trail/totalTrail*100)) : 0;
  const n            = Object.keys(lMap).length;

  // 1. Trail Consistency
  const allTrails  = RCTI.map(m=>MONTH_DATA[m]?.trail||0).filter(t=>t>0);
  const tMean      = allTrails.reduce((s,t)=>s+t,0)/allTrails.length;
  const tStd       = Math.sqrt(allTrails.reduce((s,t)=>s+(t-tMean)**2,0)/allTrails.length);
  const cv         = tStd/tMean*100;
  const consistScore = Math.round(Math.max(20, Math.min(100, 100-cv*2.5)));

  // 2. Lender Diversity
  const pcts    = Object.values(lMap).map(d=>totalTrail>0?d.trail/totalTrail:0);
  const hhi     = pcts.reduce((s,p)=>s+p*p,0);
  const minHHI  = n>1?1/n:1;
  let divScore  = n>1 ? Math.round(Math.max(10, Math.min(100,(1-hhi)/(1-minHHI)*100))) : 10;
  if (nabPct>35) divScore = Math.max(10, divScore-18);
  else if (nabPct>25) divScore = Math.max(10, divScore-10);

  // 3. Client Retention
  const prevIds    = new Set(prevL.map(l=>l.id));
  const retained   = prevL.length>0 ? mLoans.filter(l=>prevIds.has(l.id)).length/prevL.length*100 : 100;
  const retentScore= Math.round(Math.min(100, retained));

  // 4. Clawback Exposure
  const parseD = d=>{
    if(!d) return null;
    const p=d.split(" "); if(p.length<3) return null;
    const mm={Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
    return new Date(+p[2],mm[p[1]],+p[0]);
  };
  const REF       = new Date(2025,7,31);
  const activeL   = mLoans.filter(l=>l.trail>0);
  const clawRisk  = activeL.filter(l=>{ const sd=parseD(l.settleDate); return sd&&(REF-sd)/(1000*60*60*24*30.4)<24; }).length;
  const clawScore = Math.round(Math.max(20, 100-(activeL.length>0?clawRisk/activeL.length:0)*80));

  // 5. Growth Trend
  const r3   = RCTI.slice(Math.max(0,ci-2),ci+1).map(m=>MONTH_DATA[m]?.trail||0).filter(t=>t>0);
  const p3   = RCTI.slice(Math.max(0,ci-5),Math.max(0,ci-2)).map(m=>MONTH_DATA[m]?.trail||0).filter(t=>t>0);
  const avgR = r3.length ? r3.reduce((s,t)=>s+t,0)/r3.length : 0;
  const avgP = p3.length ? p3.reduce((s,t)=>s+t,0)/p3.length : avgR;
  const gPct = avgP>0 ? (avgR/avgP-1)*100 : 0;
  const growthScore = Math.round(Math.min(100,Math.max(10,50+gPct*3)));

  const overallHealth = Math.round(consistScore*0.15+divScore*0.25+retentScore*0.25+clawScore*0.15+growthScore*0.20);
  const healthGrade   = overallHealth>=80?"EXCELLENT":overallHealth>=65?"GOOD":overallHealth>=50?"FAIR":"AT RISK";
  const healthColor   = overallHealth>=80?T.green:overallHealth>=65?T.gold:overallHealth>=50?"#F97316":T.red;

  const METRICS = [
    { label:"Lender Diversity",  score:divScore,    color:T.blue,
      tip:`${n} lenders · NAB group ${nabPct.toFixed(0)}% (limit 25%)` },
    { label:"Client Retention",  score:retentScore, color:T.green,
      tip:`${retentScore}% of prior-month loans still active` },
    { label:"Trail Consistency", score:consistScore,color:T.teal,
      tip:`${cv.toFixed(1)}% monthly variation (lower = better)` },
    { label:"Growth Trend",      score:growthScore, color:T.purple,
      tip:`${gPct>=0?"+":""}${gPct.toFixed(1)}% vs 3-month prior avg` },
    { label:"Clawback Exposure", score:clawScore,   color:T.gold,
      tip:`${clawRisk} of ${activeL.length} active loans at risk (<24mo)` },
  ];

  const yData = chartData.map(d=>({...d, _val: lenderView==="count"?d.count:lenderView==="avg"?d.avgTrail:d.trail}));
  const yFmt  = v => lenderView==="count" ? String(v) : `$${(v/1000).toFixed(0)}k`;

  return (
    <div style={{ display:"flex", gap:16 }}>

      {/* Trail by Lender */}
      <div style={{ flex:"1 1 54%", background:"#fff", borderRadius:14, padding:"18px 20px",
        border:`1px solid ${T.border}`, boxShadow:"0 1px 3px rgba(0,0,0,0.06)" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:14 }}>
          <div>
            <div style={{ fontSize:14, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>
              Trail by Lender — {selectedMonth}
            </div>
            <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>
              {chartData.length} lenders · Total: <strong style={{color:T.text}}>${totalTrail.toFixed(2)}</strong>
              {maxSinglePct>25 && <span style={{marginLeft:8,color:T.red,fontWeight:700}}>⚠ {chartData[0]?.fullName} {maxSinglePct.toFixed(0)}%</span>}
            </div>
          </div>
          <div style={{ display:"flex", gap:5 }}>
            {[["trail","$ Trail"],["count","# Loans"],["avg","Avg/Loan"]].map(([v,lb])=>(
              <button key={v} onClick={()=>setLenderView(v)}
                style={{ padding:"4px 10px", borderRadius:20, fontSize:11, fontWeight:lenderView===v?700:400,
                  border:`1.5px solid ${lenderView===v?T.teal:T.border}`,
                  background:lenderView===v?`${T.teal}14`:T.bg,
                  color:lenderView===v?T.teal:T.muted, cursor:"pointer", fontFamily:"inherit" }}>
                {lb}
              </button>
            ))}
          </div>
        </div>

        <ResponsiveContainer width="100%" height={170}>
          <BarChart data={yData} margin={{ top:0, right:0, left:-14, bottom:0 }}>
            <CartesianGrid stroke="rgba(0,0,0,0.05)" vertical={false}/>
            <XAxis dataKey="name" tick={{ fill:T.muted, fontSize:10 }} axisLine={false} tickLine={false}/>
            <YAxis tickFormatter={yFmt} tick={{ fill:T.muted, fontSize:10 }} axisLine={false} tickLine={false}/>
            <Tooltip content={({ active, payload }) => {
              if (!active || !payload?.length) return null;
              const d = payload[0].payload;
              return (
                <div style={{ background:"#fff", border:`1px solid ${T.border}`, borderRadius:10,
                  padding:"10px 14px", fontSize:12, boxShadow:"0 4px 14px rgba(0,0,0,0.1)" }}>
                  <div style={{ fontWeight:700, color:T.text, marginBottom:5 }}>{d.fullName}</div>
                  <div style={{ color:T.teal, fontWeight:700 }}>Trail: ${d.trail.toFixed(2)}</div>
                  <div style={{ color:T.muted }}>Loans: {d.count} · Avg: ${d.avgTrail}/loan</div>
                  <div style={{ color:T.blue }}>{d.pct}% of total trail</div>
                </div>
              );
            }}/>
            <Bar dataKey="_val" radius={[4,4,0,0]}>
              {yData.map((d,i)=><Cell key={i} fill={d.color} fillOpacity={0.9}/>)}
            </Bar>
          </BarChart>
        </ResponsiveContainer>

        <div style={{ marginTop:8, display:"grid", gridTemplateColumns:"repeat(2,1fr)", gap:"3px 12px" }}>
          {chartData.slice(0,6).map((d,i)=>(
            <div key={i} style={{ display:"flex", alignItems:"center", gap:6, fontSize:11 }}>
              <div style={{ width:8, height:8, borderRadius:"50%", background:d.color, flexShrink:0 }}/>
              <span style={{ color:T.muted, flex:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{d.fullName}</span>
              <span style={{ fontWeight:700, color:T.text }}>{d.pct}%</span>
            </div>
          ))}
        </div>
      </div>

      {/* Portfolio Health Score */}
      <div style={{ flex:"1 1 44%", background:"#fff", borderRadius:14, padding:"18px 20px",
        border:`1px solid ${T.border}`, boxShadow:"0 1px 3px rgba(0,0,0,0.06)" }}>
        <div style={{ marginBottom:14 }}>
          <div style={{ fontSize:14, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>Portfolio Health Score</div>
          <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>5 real metrics · {selectedMonth}</div>
        </div>

        <div style={{ display:"flex", gap:16, alignItems:"flex-start" }}>
          <div style={{ display:"flex", flexDirection:"column", alignItems:"center", flexShrink:0 }}>
            <HealthGauge score={overallHealth}/>
            <div style={{ fontSize:11, fontWeight:800, color:healthColor, letterSpacing:"0.05em", textTransform:"uppercase", marginTop:4 }}>
              {healthGrade}
            </div>
          </div>
          <div style={{ flex:1, display:"flex", flexDirection:"column", gap:8 }}>
            {METRICS.map((m,i)=>(
              <div key={i}>
                <div style={{ display:"flex", justifyContent:"space-between", marginBottom:2 }}>
                  <span style={{ fontSize:11, color:T.muted }}>{m.label}</span>
                  <span style={{ fontSize:11, fontWeight:700, color:m.color }}>{m.score}</span>
                </div>
                <div style={{ height:5, background:"#F1F5F9", borderRadius:3 }}>
                  <div style={{ width:`${m.score}%`, height:"100%", background:m.color, borderRadius:3 }}/>
                </div>
                <div style={{ fontSize:9.5, color:T.dim, marginTop:1 }}>{m.tip}</div>
              </div>
            ))}
          </div>
        </div>

        {(nabPct>25 || divScore<60) && (
          <div style={{ marginTop:12, background:`${T.gold}0D`, border:`1px solid ${T.gold}30`,
            borderRadius:8, padding:"8px 12px", fontSize:11, color:T.muted }}>
            💡 <strong style={{color:T.text}}>Improve score: </strong>
            {nabPct>25 ? `Reduce NAB exposure from ${nabPct.toFixed(0)}% to below 25%. ` : ""}
            {divScore<60 ? "Grow Macquarie/Westpac/ANZ book to improve diversity." : ""}
          </div>
        )}
      </div>
    </div>
  );
};


// ─────────────────────────────────────────────────────────────────────────────
// KPI SECTION — 4 tiles with 2-month comparison
// ─────────────────────────────────────────────────────────────────────────────
const KPISection = ({ selectedMonth }) => {
  // ── Real computed values ───────────────────────────────────────────
  const RCTI_PERIODS = ["Feb 2025","Mar 2025","Apr 2025","May 2025","Jun 2025","Jul 2025","Aug 2025"];
  const curIdx  = RCTI_PERIODS.indexOf(selectedMonth);
  const prevMo  = curIdx > 0 ? RCTI_PERIODS[curIdx-1] : null;
  const prev2Mo = curIdx > 1 ? RCTI_PERIODS[curIdx-2] : null;

  const md  = MONTH_DATA[selectedMonth] || { trail:0, prev:0, loans:0, health:0, alerts:0 };
  const mdP = prevMo  ? (MONTH_DATA[prevMo]  || {}) : {};
  const mdP2= prev2Mo ? (MONTH_DATA[prev2Mo] || {}) : {};

  // Loan status counts from real LOANS data
  const curLoans = LOANS.filter(l => l.month === selectedMonth);
  const nActive  = curLoans.filter(l => l.trail >= 25).length;
  const nMissing = curLoans.filter(l => l.trail === 0 && l.balance > 0).length;
  const nReduced = curLoans.filter(l => l.trail > 0 && l.trail < 25).length;
  const prevLoans = prevMo ? LOANS.filter(l => l.month === prevMo) : [];

  // Trail change vs last month and 2 months ago
  const vs1 = mdP.trail > 0 ? { diff: md.trail - mdP.trail, pct: ((md.trail - mdP.trail)/mdP.trail*100).toFixed(1), mo: prevMo } : null;
  const vs2 = mdP2.trail > 0 ? { diff: md.trail - mdP2.trail, pct: ((md.trail - mdP2.trail)/mdP2.trail*100).toFixed(1), mo: prev2Mo } : null;

  // Loan count changes
  const loanVs1 = prevLoans.length > 0 ? curLoans.length - prevLoans.length : null;
  const prev2Loans = prev2Mo ? LOANS.filter(l => l.month === prev2Mo) : [];
  const loanVs2 = prev2Loans.length > 0 ? curLoans.length - prev2Loans.length : null;

  // Portfolio health — computed from real concentration data
  const totalTrail = curLoans.reduce((s,l)=>s+l.trail,0);
  const lenderMap = {};
  curLoans.forEach(l => { lenderMap[l.lender]=(lenderMap[l.lender]||0)+l.trail; });
  const nabTrail = (lenderMap["NAB Broker"]||0)+(lenderMap["NAB"]||0);
  const nabPct   = totalTrail > 0 ? nabTrail/totalTrail*100 : 0;
  const maxSinglePct = totalTrail > 0 ? Math.max(...Object.values(lenderMap).map(t=>t/totalTrail*100)) : 0;
  const lenderCount  = Object.keys(lenderMap).length;
  let health = 80;
  if (nabPct > 35) health -= 18; else if (nabPct > 25) health -= 10;
  if (maxSinglePct > 30) health -= 8; else if (maxSinglePct > 25) health -= 4;
  health -= nMissing * 4;
  health -= nReduced * 1;
  if (lenderCount >= 8) health += 6; else if (lenderCount >= 5) health += 3;
  health = Math.max(0, Math.min(100, Math.round(health)));
  const healthPrev = mdP.health || 0;
  const healthDiff = healthPrev > 0 ? health - healthPrev : 0;

  // Alerts
  const alertsCount    = ALERTS.length;
  const criticalAlerts = ALERTS.filter(a => a.sev==="high").length;
  const medAlerts      = ALERTS.filter(a => a.sev==="medium").length;

  const Tile = ({ accent, icon, label, main, rows }) => (
    <div style={{ flex:1, background:"#fff", borderRadius:14, padding:"18px 20px",
      boxShadow:"0 1px 3px rgba(0,0,0,0.06)", border:`1px solid ${T.border}`,
      borderTop:`3px solid ${accent}`, display:"flex", flexDirection:"column", gap:10 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center" }}>
        <div style={{ fontSize:10, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:"0.07em" }}>{label}</div>
        <div style={{ width:30, height:30, borderRadius:"50%", background:`${accent}15`,
          display:"flex", alignItems:"center", justifyContent:"center", color:accent }}>{icon}</div>
      </div>
      <div style={{ fontSize:28, fontWeight:800, color:T.text, fontFamily:"Sora,sans-serif", lineHeight:1 }}>{main}</div>
      <div style={{ display:"flex", flexDirection:"column", gap:5 }}>
        {rows.map((r, i) => r && (
          <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
            fontSize:11, borderTop: i===0 ? `1px solid ${T.border}` : "none", paddingTop: i===0 ? 6 : 0 }}>
            <span style={{ color:T.muted }}>{r.label}</span>
            <span style={{ fontWeight:700, color: r.positive===true ? T.green : r.positive===false ? T.red : T.muted }}>
              {r.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );

  const fmtDiff = (d, pct, mo, prefix="$") => {
    if (d === null || d === undefined) return { label: mo || "—", value:"No data", positive:null };
    const pos = d >= 0;
    const abs = Math.abs(d);
    return {
      label: `vs ${mo}`,
      value: `${pos?"+":"-"}${prefix}${prefix==="$"?abs.toFixed(2):abs} (${pos?"+":""}${pct}%)`,
      positive: pos
    };
  };


  return (

  <div style={{ display:"flex", gap:14 }}>
    {/* Trail Income */}
    <Tile accent={T.teal} icon={<TrendingUp size={15}/>}
      label={`Trail Income — ${selectedMonth}`}
      main={`$${md.trail.toLocaleString("en-AU",{minimumFractionDigits:2,maximumFractionDigits:2})}`}
      rows={[
        vs1 ? fmtDiff(vs1.diff, vs1.pct, vs1.mo) : { label:"vs last month", value:"No prior data", positive:null },
        vs2 ? fmtDiff(vs2.diff, vs2.pct, vs2.mo) : { label:"vs 2 months ago", value:"No prior data", positive:null },
        { label:"Total book trail", value:`$${totalTrail.toFixed(2)}`, positive:null }
      ]}
    />

    {/* Loan Accounts */}
    <Tile accent={T.blue} icon={<FileText size={15}/>}
      label="Active Loan Accounts"
      main={String(curLoans.length)}
      rows={[
        { label:"Active / Missing / Reduced", value:`${nActive} · ${nMissing} · ${nReduced}`,
          positive: nMissing===0 && nReduced===0 },
        loanVs1!==null ? { label:`vs ${prevMo}`, value:`${loanVs1>=0?"+":""}${loanVs1} accounts`, positive:loanVs1>=0 } : null,
        loanVs2!==null ? { label:`vs ${prev2Mo}`, value:`${loanVs2>=0?"+":""}${loanVs2} accounts`, positive:loanVs2>=0 } : null,
      ]}
    />

    {/* Portfolio Health */}
    <Tile accent={T.gold} icon={<Star size={15}/>}
      label="Portfolio Health Score"
      main={`${health} / 100`}
      rows={[
        { label:"NAB concentration", value:`${nabPct.toFixed(1)}% (limit 25%)`, positive: nabPct<=25 },
        { label:"Lender diversity", value:`${lenderCount} lenders`, positive: lenderCount>=8 },
        healthDiff!==0 ? { label:`vs ${prevMo}`, value:`${healthDiff>0?"+":""}${healthDiff} pts`, positive:healthDiff>=0 }
                       : { label:"Health factors", value:`${nMissing} missing loans`, positive:nMissing===0 },
      ]}
    />

    {/* Alerts */}
    <Tile accent={T.red} icon={<Bell size={15}/>}
      label="Active Alerts"
      main={String(alertsCount)}
      rows={[
        { label:"Critical / High alerts", value:String(criticalAlerts), positive: criticalAlerts===0 },
        { label:"Medium alerts", value:String(medAlerts), positive: medAlerts===0 },
        { label:"Status", value: criticalAlerts>0?"Action required":"Monitored", positive: criticalAlerts===0 },
      ]}
    />
  </div>
  );
};


const DashboardView = ({ setView, selectedMonth }) => {
  const [trendPeriod, setTrendPeriod] = useState("6M");
  const [lenderView,  setLenderView]  = useState("trail");
  const _tlen    = trailHistory.length;
  const trendData = trendPeriod === "3M" ? trailHistory.slice(Math.max(0,_tlen-3))
                  : trendPeriod === "6M" ? trailHistory.slice(Math.max(0,_tlen-6))
                  : trailHistory;  const md = MONTH_DATA[selectedMonth] || MONTH_DATA["May 2025"];
  const diff = md.trail - md.prev;
  const pct  = ((diff / md.prev) * 100).toFixed(1);
  const diffStr = `${diff >= 0 ? "+" : ""}$${Math.abs(diff).toLocaleString()} vs prev (${diff >= 0 ? "+" : ""}${pct}%)`;

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:20 }}>

      {/* ── KPI tiles + 2-month comparison ─────────────────────────────── */}
      <KPISection selectedMonth={selectedMonth}/>

      {/* Trail chart */}
      <Card>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:18 }}>
          <div>
            <div style={{ fontSize:14, fontWeight:600, color:T.text, fontFamily:"Sora,sans-serif" }}>Trail Income — 12 Month Trend</div>
            <div style={{ fontSize:11, color:T.muted, marginTop:3 }}>Gross trail vs net after clawbacks · Jun 2024 – Aug 2025</div>
          </div>
          <div style={{ display:"flex", gap:6 }}>
            {["3M","6M","All"].map(p => (
              <button key={p} onClick={() => setTrendPeriod(p)}
                style={{ padding:"4px 11px", borderRadius:20, fontSize:11, fontWeight: trendPeriod===p?700:500,
                  border:`1.5px solid ${trendPeriod===p ? T.teal : T.border}`,
                  background: trendPeriod===p ? `${T.teal}14` : T.bg,
                  color: trendPeriod===p ? T.teal : T.muted, cursor:"pointer", fontFamily:"inherit" }}>
                {p}
              </button>
            ))}
          </div>
          <div style={{ display:"none" }}>
          </div>
          <div style={{ display:"flex", gap:18, fontSize:11, color:T.muted }}>
            {[{ c:T.teal, l:"Gross Trail" },{ c:T.purple, l:"Net Trail" }].map((item, i) => (
              <div key={i} style={{ display:"flex", alignItems:"center", gap:6 }}>
                <div style={{ width:20, height:2, background:item.c, borderRadius:2 }}/>
                <span>{item.l}</span>
              </div>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={210}>
          <AreaChart data={trendData} margin={{ top:4, right:4, left:-12, bottom:0 }}>
            <defs>
              <linearGradient id="gTeal" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={T.teal}   stopOpacity={0.18}/>
                <stop offset="95%" stopColor={T.teal}   stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="gPurp" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={T.purple} stopOpacity={0.14}/>
                <stop offset="95%" stopColor={T.purple} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(0,0,0,0.05)" vertical={false}/>
            <XAxis dataKey="m" tick={{ fill:T.muted, fontSize:11 }} axisLine={false} tickLine={false}/>
            <YAxis tickFormatter={v => `$${(v/1000).toFixed(0)}k`} tick={{ fill:T.muted, fontSize:11 }} axisLine={false} tickLine={false} domain={[0, 3500]}/>
            <Tooltip content={<ChartTip/>}/>
            <Area type="monotone" dataKey="gross" name="Gross Trail" stroke={T.teal}   strokeWidth={2.5} fill="url(#gTeal)" dot={false} activeDot={{ r:4, fill:T.teal,   strokeWidth:0 }}/>
            <Area type="monotone" dataKey="net"   name="Net Trail"   stroke={T.purple} strokeWidth={2}   fill="url(#gPurp)" dot={false} activeDot={{ r:4, fill:T.purple, strokeWidth:0 }}/>
          </AreaChart>
        </ResponsiveContainer>
      </Card>

            {/* Lender + Health */}
      <LenderHealthSection selectedMonth={selectedMonth} lenderView={lenderView} setLenderView={setLenderView}/>

      {/* Insights + Alerts */}
      <div style={{ display:"flex", gap:16 }}>
        <Card style={{ flex:"1 1 62%", padding:"20px 22px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <div style={{ background:"#EDE9FE", padding:7, borderRadius:8, color:T.purple, display:"flex" }}><Sparkles size={15}/></div>
              <div>
                <div style={{ fontSize:13, fontWeight:600, color:T.text, fontFamily:"Sora,sans-serif" }}>AI Portfolio Insights</div>
                <div style={{ fontSize:11, color:T.muted }}>5 insights generated for {selectedMonth}</div>
              </div>
            </div>
            <button onClick={() => setView("insights")}
              style={{ fontSize:11, color:T.purple, background:"#EDE9FE", padding:"5px 11px", borderRadius:8, fontWeight:500, cursor:"pointer", border:"none", fontFamily:"inherit" }}>
              View All →
            </button>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:10 }}>
            {INSIGHTS.slice(0, 3).map(ins => {
              const p = priConfig[ins.pri];
              return (
                <div key={ins.id} style={{ background:p.bg, borderRadius:10, padding:"13px 15px", border:`1px solid ${p.border}` }}>
                  <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:5 }}>
                    <div style={{ fontSize:12, fontWeight:600, color:T.text, flex:1 }}>{ins.title}</div>
                    <span style={{ background:"white", color:p.color, fontSize:10, fontWeight:700, padding:"2px 8px", borderRadius:20, marginLeft:10, whiteSpace:"nowrap", flexShrink:0, border:`1px solid ${p.border}` }}>{ins.badge}</span>
                  </div>
                  <div style={{ fontSize:12, color:T.muted, lineHeight:"1.6" }}>{ins.body.slice(0, 115)}…</div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card style={{ flex:"1 1 38%", padding:"20px 22px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
            <div style={{ display:"flex", alignItems:"center", gap:10 }}>
              <div style={{ background:"#FEF2F2", padding:7, borderRadius:8, color:T.red, display:"flex" }}><Bell size={15}/></div>
              <div>
                <div style={{ fontSize:13, fontWeight:600, color:T.text, fontFamily:"Sora,sans-serif" }}>Active Alerts</div>
                <div style={{ fontSize:11, color:T.muted }}>{md.alerts} this month</div>
              </div>
            </div>
            <button onClick={() => setView("alerts")}
              style={{ background:"#FEF2F2", color:T.red, borderRadius:20, padding:"2px 9px", fontSize:10, fontWeight:700, border:"none", cursor:"pointer", fontFamily:"inherit" }}>
              2 HIGH
            </button>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:8 }}>
            {ALERTS.map(a => (
              <div key={a.id} style={{ display:"flex", gap:10, alignItems:"flex-start", padding:"10px 12px", borderRadius:8, background:T.bg, border:`1px solid ${T.border}`, borderLeft:`3px solid ${sevColor(a.sev)}` }}>
                <AlertTriangle size={13} color={sevColor(a.sev)} style={{ marginTop:2, flexShrink:0 }}/>
                <div style={{ flex:1, minWidth:0 }}>
                  <div style={{ fontSize:12, fontWeight:600, color:T.text, display:"flex", justifyContent:"space-between", gap:4 }}>
                    <span style={{ overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{a.title}</span>
                    {a.amount != null && (
                      <span style={{ color:a.amount > 0 ? T.green : T.red, fontWeight:700, flexShrink:0, fontSize:11 }}>
                        {a.amount > 0 ? "+" : ""}{dollar(a.amount)}
                      </span>
                    )}
                  </div>
                  <div style={{ fontSize:11, color:T.muted, marginTop:2, lineHeight:"1.4" }}>{a.desc.slice(0, 62)}…</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────
// MONTH COMPARISON CARD
// ─────────────────────────────────────────────
const MonthComparisonCard = ({ data, stdDays }) => {
  // Build labels from MONTH_OPTIONS (already correct: "Feb 2025", "Aug 2025", etc.)
  const labels = data.map((d, i) => ({
    idx: i,
    full: MONTH_OPTIONS[i] || d.m,
    short: d.m,
  }));

  // Only show months that have real data (gross > 0)
  const dataLabels = labels.filter(l => data[l.idx].gross > 0);

  // Default to last two real data months (Jul 2025 = idx 10, Aug 2025 = idx 11)
  const lastIdx        = dataLabels.length > 0 ? dataLabels[dataLabels.length - 1].idx : 11;
  const secondLastIdx  = dataLabels.length > 1 ? dataLabels[dataLabels.length - 2].idx : 10;
  const [selA, setSelA] = useState(secondLastIdx);
  const [selB, setSelB] = useState(lastIdx);

  const mA = data[selA];
  const mB = data[selB];
  const lA = labels[selA].full;
  const lB = labels[selB].full;

  const same = selA === selB;

  const d = same ? null : {
    gross:    mB.gross - mA.gross,
    grossPct: +((mB.gross - mA.gross) / mA.gross * 100).toFixed(1),
    net:      mB.net   - mA.net,
    netPct:   +((mB.net   - mA.net)   / mA.net   * 100).toFixed(1),
    norm:     mB.norm  - mA.norm,
    normPct:  +((mB.norm  - mA.norm)  / mA.norm  * 100).toFixed(1),
    perDay:   mB.perDay - mA.perDay,
    perDayPct: +((mB.perDay - mA.perDay) / mA.perDay * 100).toFixed(1),
    loans:    mB.loans - mA.loans,
    dayDiff:  mB.days  - mA.days,
  };

  const barData = same ? [] : [
    { name:"Gross Trail",    [lA]: mA.gross, [lB]: mB.gross },
    { name:"Day-Normalised", [lA]: mA.norm,  [lB]: mB.norm  },
    { name:"Net Trail",      [lA]: mA.net,   [lB]: mB.net   },
  ];

  const selectorStyle = (color) => ({
    width:"100%", padding:"9px 14px", borderRadius:9,
    border:`2px solid ${color}50`, background:`${color}08`,
    color:T.text, fontSize:13, fontWeight:600, cursor:"pointer",
    fontFamily:"inherit", outline:"none", appearance:"none",
    backgroundImage:`url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12'%3E%3Cpath d='M2 4l4 4 4-4' stroke='%2364748b' fill='none' stroke-width='1.5'/%3E%3C/svg%3E")`,
    backgroundRepeat:"no-repeat", backgroundPosition:"right 12px center",
    paddingRight:"34px",
  });

  const MetricRow = ({ label, vA, vB, diff, diffPct, highlight }) => {
    const pos = diff > 0, neg = diff < 0, zero = diff === 0 || same;
    const col = zero ? T.muted : pos ? T.green : T.red;
    return (
      <tr style={{ borderBottom:`1px solid ${T.border}` }}>
        <td style={{ padding:"9px 12px", fontSize:12, color:T.muted, fontWeight:500 }}>{label}</td>
        <td style={{ padding:"9px 12px", fontSize:12, fontWeight:highlight?700:600, color:highlight?T.teal:T.text, textAlign:"right" }}>{vA}</td>
        <td style={{ padding:"9px 12px", textAlign:"center" }}>
          {!same && (
            <span style={{ fontSize:11, fontWeight:700, color:col }}>
              {pos?"+":neg?"-":""}{typeof diff==="number" && diff!==0 ? `$${Math.abs(diff).toLocaleString()}` : "—"}
              {diffPct!=null && diff!==0 && <span style={{ fontSize:10, marginLeft:4 }}>({pos?"+":""}{diffPct}%)</span>}
            </span>
          )}
          {same && <span style={{ color:T.muted, fontSize:12 }}>—</span>}
        </td>
        <td style={{ padding:"9px 12px", fontSize:12, fontWeight:highlight?700:600, color:highlight?T.purple:T.text, textAlign:"right" }}>{vB}</td>
      </tr>
    );
  };

  return (
    <Card>
      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:20 }}>
        <div>
          <div style={{ fontSize:14, fontWeight:600, color:T.text, fontFamily:"Sora,sans-serif" }}>Custom Month Comparison</div>
          <div style={{ fontSize:11, color:T.muted, marginTop:3 }}>Select any two months to compare trail income side by side — actual and day-normalised</div>
        </div>
        {!same && d && (
          <div style={{ textAlign:"right", flexShrink:0, marginLeft:16 }}>
            <div style={{ fontSize:11, color:T.muted, marginBottom:2 }}>Day-adj difference</div>
            <div style={{ fontSize:20, fontWeight:700, color:d.normPct>=0?T.green:T.red, fontFamily:"Sora,sans-serif" }}>
              {d.normPct>=0?"+":""}{d.normPct}%
            </div>
          </div>
        )}
      </div>

      {/* Month selectors */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 44px 1fr", gap:12, alignItems:"end", marginBottom:22 }}>
        <div>
          <div style={{ fontSize:10, color:T.muted, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:6 }}>
            <span style={{ color:T.teal }}>●</span> Month A
          </div>
          <select value={selA} onChange={e => setSelA(+e.target.value)} style={selectorStyle(T.teal)}>
            {dataLabels.map(m => <option key={m.idx} value={m.idx}>{m.full}</option>)}
          </select>
        </div>

        <div style={{ display:"flex", alignItems:"center", justifyContent:"center", paddingBottom:2 }}>
          <div style={{ width:38, height:38, borderRadius:"50%", background:T.bg, border:`2px solid ${T.border}`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:11, fontWeight:800, color:T.muted }}>
            VS
          </div>
        </div>

        <div>
          <div style={{ fontSize:10, color:T.muted, fontWeight:700, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:6 }}>
            <span style={{ color:T.purple }}>●</span> Month B
          </div>
          <select value={selB} onChange={e => setSelB(+e.target.value)} style={selectorStyle(T.purple)}>
            {dataLabels.map(m => <option key={m.idx} value={m.idx}>{m.full}</option>)}
          </select>
        </div>
      </div>

      {same ? (
        <div style={{ textAlign:"center", padding:"32px 0", color:T.muted, fontSize:13 }}>
          Please select two <strong>different</strong> months to compare.
        </div>
      ) : (
        <>
          {/* Days badge row */}
          <div style={{ display:"grid", gridTemplateColumns:"1fr 44px 1fr", gap:12, marginBottom:14 }}>
            <div style={{ background:`${T.teal}08`, border:`1.5px solid ${T.teal}30`, borderRadius:9, padding:"10px 14px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span style={{ fontSize:13, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>{lA}</span>
              <span style={{ background:`${T.teal}18`, color:T.teal, fontSize:11, fontWeight:700, padding:"2px 9px", borderRadius:20 }}>{mA.days} days</span>
            </div>
            <div/>
            <div style={{ background:`${T.purple}08`, border:`1.5px solid ${T.purple}30`, borderRadius:9, padding:"10px 14px", display:"flex", justifyContent:"space-between", alignItems:"center" }}>
              <span style={{ fontSize:13, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>{lB}</span>
              <span style={{ background:`${T.purple}18`, color:T.purple, fontSize:11, fontWeight:700, padding:"2px 9px", borderRadius:20 }}>{mB.days} days</span>
            </div>
          </div>

          {/* Metrics comparison table */}
          <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:10, overflow:"hidden", marginBottom:18 }}>
            <table style={{ width:"100%", borderCollapse:"collapse" }}>
              <thead>
                <tr style={{ background:T.bg }}>
                  <th style={{ padding:"9px 12px", textAlign:"left",  fontSize:10, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:"0.05em", borderBottom:`1px solid ${T.border}` }}>Metric</th>
                  <th style={{ padding:"9px 12px", textAlign:"right", fontSize:10, fontWeight:700, color:T.teal,  textTransform:"uppercase", letterSpacing:"0.05em", borderBottom:`1px solid ${T.border}` }}>{lA}</th>
                  <th style={{ padding:"9px 12px", textAlign:"center",fontSize:10, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:"0.05em", borderBottom:`1px solid ${T.border}` }}>Change B−A</th>
                  <th style={{ padding:"9px 12px", textAlign:"right", fontSize:10, fontWeight:700, color:T.purple,textTransform:"uppercase", letterSpacing:"0.05em", borderBottom:`1px solid ${T.border}` }}>{lB}</th>
                </tr>
              </thead>
              <tbody>
                <MetricRow label="Gross Trail"              vA={`$${mA.gross.toLocaleString()}`}   vB={`$${mB.gross.toLocaleString()}`}   diff={d.gross}   diffPct={d.grossPct}   />
                <MetricRow label="Net Trail"                vA={`$${mA.net.toLocaleString()}`}     vB={`$${mB.net.toLocaleString()}`}     diff={d.net}     diffPct={d.netPct}     />
                <MetricRow label={`Day-Norm (${stdDays}d)`} vA={`$${mA.norm.toLocaleString()}`}    vB={`$${mB.norm.toLocaleString()}`}    diff={d.norm}    diffPct={d.normPct}    highlight />
                <MetricRow label="Daily Rate ($/day)"       vA={`$${mA.perDay.toLocaleString()}`}  vB={`$${mB.perDay.toLocaleString()}`}  diff={d.perDay}  diffPct={d.perDayPct}  />
                <tr>
                  <td style={{ padding:"9px 12px", fontSize:12, color:T.muted, fontWeight:500 }}>Active Loans</td>
                  <td style={{ padding:"9px 12px", fontSize:12, fontWeight:600, color:T.text, textAlign:"right" }}>{mA.loans}</td>
                  <td style={{ padding:"9px 12px", textAlign:"center" }}>
                    <span style={{ fontSize:11, fontWeight:700, color:d.loans===0?T.muted:d.loans>0?T.green:T.red }}>
                      {d.loans===0 ? "No change" : `${d.loans>0?"+":""}${d.loans} loans`}
                    </span>
                  </td>
                  <td style={{ padding:"9px 12px", fontSize:12, fontWeight:600, color:T.text, textAlign:"right" }}>{mB.loans}</td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Bar chart */}
          <div style={{ marginBottom:16 }}>
            <div style={{ fontSize:12, fontWeight:600, color:T.text, marginBottom:12, display:"flex", justifyContent:"space-between" }}>
              <span>Visual Comparison</span>
              <div style={{ display:"flex", gap:16, fontSize:11, color:T.muted }}>
                <div style={{ display:"flex", alignItems:"center", gap:5 }}><div style={{ width:10, height:10, borderRadius:2, background:T.teal }}/>{lA}</div>
                <div style={{ display:"flex", alignItems:"center", gap:5 }}><div style={{ width:10, height:10, borderRadius:2, background:T.purple }}/>{lB}</div>
              </div>
            </div>
            <ResponsiveContainer width="100%" height={150}>
              <BarChart data={barData} margin={{ top:0, right:0, left:-10, bottom:0 }} barCategoryGap="30%">
                <CartesianGrid stroke="rgba(0,0,0,0.05)" vertical={false}/>
                <XAxis dataKey="name" tick={{ fill:T.muted, fontSize:11 }} axisLine={false} tickLine={false}/>
                <YAxis tickFormatter={v => `$${(v/1000).toFixed(0)}k`} tick={{ fill:T.muted, fontSize:11 }} axisLine={false} tickLine={false} domain={[0, 3500]}/>
                <Tooltip content={<ChartTip/>}/>
                <Bar dataKey={lA} fill={T.teal}   fillOpacity={0.85} radius={[3,3,0,0]}/>
                <Bar dataKey={lB} fill={T.purple} fillOpacity={0.85} radius={[3,3,0,0]}/>
              </BarChart>
            </ResponsiveContainer>
          </div>

          {/* Verdict banner */}
          <div style={{ padding:"12px 16px", background:d.normPct>0?"#ECFDF5":"#FEF2F2", borderRadius:10, border:`1px solid ${d.normPct>0?"#A7F3D0":"#FECACA"}`, fontSize:13, color:T.text, lineHeight:"1.65" }}>
            <strong>{lB}</strong> {d.normPct>=0 ? "outperformed" : "underperformed"} <strong>{lA}</strong> by{" "}
            <strong style={{ color:d.normPct>=0?T.green:T.red }}>{Math.abs(d.normPct)}%</strong> on a day-normalised basis
            {" "}(<strong>{d.norm>=0?"+":""}{d.norm>=0?"$":"−$"}{Math.abs(d.norm).toLocaleString()}</strong>).
            {d.dayDiff !== 0 && (
              <span style={{ color:T.muted }}>
                {" "}The raw actual difference was <strong style={{ color:T.muted }}>{d.grossPct>=0?"+":""}{d.grossPct}%</strong> — the {Math.abs((d.normPct - d.grossPct)).toFixed(1)}% gap comes from {lB} having{" "}
                <strong>{Math.abs(d.dayDiff)} {d.dayDiff>0?"more":"fewer"} day{Math.abs(d.dayDiff)>1?"s":""}</strong> than {lA}.
              </span>
            )}
          </div>
        </>
      )}
    </Card>
  );
};


// ─────────────────────────────────────────────
// TRAIL ANALYSIS VIEW  (with Day-Normalisation)
// ─────────────────────────────────────────────
const AnalysisView = ({ selectedMonth }) => {
  const [stdDays,   setStdDays]   = useState(30);
  const [chartView,   setChartView]   = useState("both");
  const [distortMode, setDistortMode] = useState("top3");  // 'top3'|'all'|'pick'
  const [pickedMonths,setPickedMonths] = useState([]); // "gross" | "norm" | "both" | "daily"

  // ── Compute from real trailHistory ─────────────────────────────────────────
  const data = trailHistory.map((d, i) => {
    const norm    = normTrail(d.gross, d.days, stdDays);
    const prev    = i > 0 ? trailHistory[i-1] : null;
    const prevNrm = prev ? normTrail(prev.gross, prev.days, stdDays) : null;
    const actMoM  = prev && prev.gross > 0 ? +((d.gross - prev.gross)/prev.gross*100).toFixed(1) : null;
    const nrmMoM  = prevNrm && prevNrm > 0 ? +((norm - prevNrm)/prevNrm*100).toFixed(1) : null;
    const distortion = actMoM!=null && nrmMoM!=null ? +((actMoM-nrmMoM).toFixed(1)) : null;
    return { ...d, norm, actMoM, nrmMoM, distortion, perDay: d.days>0 ? Math.round(d.gross/d.days) : 0 };
  });
  const realData   = data.filter(d => d.gross > 0);
  const firstReal  = realData[0];
  const lastReal   = realData[realData.length-1];

  // ── Summary stats ──────────────────────────────────────────────────────────
  const growthPct  = firstReal && lastReal && firstReal.gross > 0
    ? +((lastReal.gross - firstReal.gross)/firstReal.gross*100).toFixed(1) : 0;
  const totalTrail = realData.reduce((s,d)=>s+d.gross,0);
  const avgMonthly = realData.length > 0 ? totalTrail/realData.length : 0;
  const avgDaily   = realData.length > 0
    ? Math.round(realData.reduce((s,d)=>s+d.perDay,0)/realData.length) : 0;
  const bestActual = realData.length ? realData.reduce((b,d)=>d.gross>b.gross?d:b) : null;
  const worstMonth = realData.length ? realData.reduce((b,d)=>d.gross<b.gross?d:b) : null;
  const bestNorm   = realData.length ? realData.reduce((b,d)=>d.norm>b.norm?d:b)   : null;

  // Full label from MONTH_OPTIONS
  const getLbl = m => MONTH_OPTIONS.find(mo=>mo.startsWith(m)) || `${m} 2025`;
  const fmtMo  = m => getLbl(m);   // e.g. "May 2025"

  const periodLabel = firstReal && lastReal
    ? `${fmtMo(firstReal.m)} → ${fmtMo(lastReal.m)}`
    : "No data";

  // ── Distortion highlights (top 3 most distorted) ───────────────────────────
  const insights = [...realData]
    .filter(d => d.distortion!=null)
    .sort((a,b)=>Math.abs(b.distortion)-Math.abs(a.distortion))
    .slice(0,3);

  // ── Distortion display months ────────────────────────────────────────────
  const allRealFull = realData.map(d=>({ ...d, fullLabel: MONTH_OPTIONS.find(mo=>mo.startsWith(d.m))||`${d.m} 2025` }));
  const displayMonths = distortMode==="top3" ? insights
                      : distortMode==="all"  ? allRealFull
                      : pickedMonths.map(lbl=>allRealFull.find(d=>d.fullLabel===lbl)).filter(Boolean);
  const togglePick = lbl => setPickedMonths(prev=>
    prev.includes(lbl) ? prev.filter(x=>x!==lbl) : prev.length<4 ? [...prev,lbl] : prev
  );

  // ── Lender MoM data ────────────────────────────────────────────────────────
  const RCTI      = ["Feb 2025","Mar 2025","Apr 2025","May 2025","Jun 2025","Jul 2025","Aug 2025"];
  const curMo     = selectedMonth || "Aug 2025";
  const ci        = RCTI.indexOf(curMo);
  const prevMo    = ci > 0 ? RCTI[ci-1] : null;
  const [lenderMo, setLenderMo] = useState(curMo);
  const lci       = RCTI.indexOf(lenderMo);
  const lenderPrevMo = lci > 0 ? RCTI[lci-1] : null;
  const curL   = LOANS.filter(l=>l.month===lenderMo);
  const prevL  = lenderPrevMo ? LOANS.filter(l=>l.month===lenderPrevMo) : [];
  const palette= ["#F59E0B","#06B6D4","#3B82F6","#8B5CF6","#F97316","#10B981","#94A3B8","#EC4899","#14B8A6","#64748B","#A78BFA"];

  const curMap={}, prevMap={};
  curL.forEach(l=>{
    curMap[l.lender]=curMap[l.lender]||{trail:0,count:0};
    curMap[l.lender].trail+=l.trail; curMap[l.lender].count++;
  });
  prevL.forEach(l=>{
    prevMap[l.lender]=prevMap[l.lender]||{trail:0,count:0};
    prevMap[l.lender].trail+=l.trail; prevMap[l.lender].count++;
  });
  const totCur = Object.values(curMap).reduce((s,v)=>s+v.trail,0);
  const lenderMonthLabel = lenderMo;
  const lenderPrevLabel  = lenderPrevMo;

  const lenderStats = Object.entries(curMap)
    .sort((a,b)=>b[1].trail-a[1].trail)
    .map(([name,cur],i)=>{
      const prev    = prevMap[name]||{trail:0,count:0};
      const chgAbs  = Math.round((cur.trail - prev.trail)*100)/100;
      const chgPct  = prev.trail>0 ? +((chgAbs/prev.trail)*100).toFixed(1) : null;
      const cntChg  = cur.count - (prev.count||0);
      const isNew   = prev.trail===0 && cur.trail>0;
      const isGone  = prev.trail>0  && cur.trail===0;
      // 3-month mini trend
      const trend3  = RCTI.slice(Math.max(0,ci-2),ci+1).map(m=>{
        const loans = LOANS.filter(l=>l.month===m&&l.lender===name);
        return Math.round(loans.reduce((s,l)=>s+l.trail,0)*100)/100;
      });
      return { name, trail:Math.round(cur.trail*100)/100, count:cur.count,
               pct:totCur>0?+(cur.trail/totCur*100).toFixed(1):0,
               chgAbs, chgPct, cntChg, isNew, isGone, color:palette[i%palette.length], trend3, prevMoLabel:lenderPrevMo };
    });

  // ── Chart data ─────────────────────────────────────────────────────────────
  // Use full 12-month data for context, but mark zero months
  const yDomain = (() => {
    const vals = data.map(d=>d.gross).filter(v=>v>0);
    const min  = vals.length ? Math.floor(Math.min(...vals)*0.9/100)*100 : 0;
    const max  = vals.length ? Math.ceil(Math.max(...vals)*1.1/100)*100  : 3500;
    return [0, max];
  })();

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:20 }}>

      {/* ── Summary Stats ──────────────────────────────────────────────────── */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14 }}>
        {[
          { label:`${realData.length}-Month Growth`,   value:`${growthPct>=0?"+":""}${growthPct}%`, sub:periodLabel, c:T.teal,
            badge: growthPct>10?"Strong ↑":growthPct>0?"Positive ↑":growthPct<-10?"Weak ↓":"Flat →" },
          { label:"Best Actual Month",  value:bestActual?fmtMo(bestActual.m):"—", sub:bestActual?`$${bestActual.gross.toFixed(2)} gross trail`:"", c:T.gold },
          { label:"Best Day-Adj Month", value:bestNorm?fmtMo(bestNorm.m):"—", sub:bestNorm?`$${bestNorm.norm.toLocaleString()} on ${stdDays}-day basis`:"", c:T.purple },
          { label:"Avg Monthly Trail",  value:`$${Math.round(avgMonthly).toLocaleString()}`, sub:`$${avgDaily}/day · $${Math.round(totalTrail).toLocaleString()} total`, c:T.blue },
        ].map((s,i)=>(
          <div key={i} style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:12,
            padding:"18px 20px", boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
            <div style={{ fontSize:11, color:T.muted, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:6 }}>{s.label}</div>
            <div style={{ fontSize:21, fontWeight:700, color:s.c, fontFamily:"Sora,sans-serif" }}>{s.value}</div>
            {s.badge && <div style={{ fontSize:10, color:s.c, fontWeight:700, marginTop:3 }}>{s.badge}</div>}
            <div style={{ fontSize:11, color:T.muted, marginTop:4 }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* ── Second row: Worst month + trend stats ──────────────────────────── */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:14 }}>
        {[
          { label:"Worst Month",           value:worstMonth?fmtMo(worstMonth.m):"—",       sub:worstMonth?`$${worstMonth.gross.toFixed(2)} gross trail`:"", c:T.red },
          { label:"Latest Month Trail",    value:`$${lastReal?lastReal.gross.toFixed(2):"0"}`, sub:lastReal?`${lastReal.loans} loans · ${lastReal.days} days`:"", c:T.text },
          { label:"Latest Day-Adj Trail",  value:`$${lastReal?lastReal.norm.toLocaleString():"0"}`, sub:`Normalised to ${stdDays} days`, c:T.purple },
          { label:"Latest Daily Rate",     value:`$${lastReal?lastReal.perDay:"0"}/day`, sub:lastReal?`$${lastReal.gross.toFixed(2)} ÷ ${lastReal.days} days`:"", c:T.blue },
        ].map((s,i)=>(
          <div key={i} style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:12,
            padding:"14px 18px", boxShadow:"0 1px 4px rgba(0,0,0,0.04)" }}>
            <div style={{ fontSize:10, color:T.muted, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:5 }}>{s.label}</div>
            <div style={{ fontSize:18, fontWeight:700, color:s.c, fontFamily:"Sora,sans-serif" }}>{s.value}</div>
            <div style={{ fontSize:11, color:T.muted, marginTop:3 }}>{s.sub}</div>
          </div>
        ))}
      </div>

      {/* ── Main trend chart with view toggles ──────────────────────────────── */}
      <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, padding:"20px 22px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <div>
            <div style={{ fontSize:14, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>Monthly Trail — Detailed View</div>
            <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>All RCTI periods · {periodLabel}</div>
          </div>
          <div style={{ display:"flex", gap:6 }}>
            {[["both","Gross + Norm"],["gross","Gross Only"],["norm","Day-Adj Only"],["daily","Daily Rate"]].map(([v,lb])=>(
              <button key={v} onClick={()=>setChartView(v)}
                style={{ padding:"4px 10px", borderRadius:20, fontSize:11, fontWeight:chartView===v?700:400,
                  border:`1.5px solid ${chartView===v?T.teal:T.border}`,
                  background:chartView===v?`${T.teal}14`:T.bg,
                  color:chartView===v?T.teal:T.muted, cursor:"pointer", fontFamily:"inherit" }}>
                {lb}
              </button>
            ))}
          </div>
        </div>
        <ResponsiveContainer width="100%" height={210}>
          <AreaChart data={data} margin={{ top:4, right:4, left:-12, bottom:0 }}>
            <defs>
              <linearGradient id="aG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={T.teal}   stopOpacity={0.2}/>
                <stop offset="95%" stopColor={T.teal}   stopOpacity={0}/>
              </linearGradient>
              <linearGradient id="nG" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={T.purple} stopOpacity={0.12}/>
                <stop offset="95%" stopColor={T.purple} stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(0,0,0,0.05)" vertical={false}/>
            <XAxis dataKey="m" tick={{ fill:T.muted, fontSize:11 }} axisLine={false} tickLine={false}/>
            <YAxis tickFormatter={v=>chartView==="daily"?`$${v}`:`$${(v/1000).toFixed(1)}k`}
              tick={{ fill:T.muted, fontSize:11 }} axisLine={false} tickLine={false} domain={yDomain}/>
            <Tooltip content={<ChartTip/>}/>
            {(chartView==="both"||chartView==="gross") &&
              <Area type="monotone" dataKey="gross" name="Gross Trail (inc GST)" stroke={T.teal} strokeWidth={2.5} fill="url(#aG)" dot={false} activeDot={{ r:4 }}/>}
            {(chartView==="both"||chartView==="norm") &&
              <Area type="monotone" dataKey="norm"  name={`Day-Norm (${stdDays}d)`} stroke={T.purple} strokeWidth={2} strokeDasharray="5 3" fill="url(#nG)" dot={false} activeDot={{ r:4 }}/>}
            {chartView==="daily" &&
              <Area type="monotone" dataKey="perDay" name="Daily Rate ($/day)" stroke={T.gold} strokeWidth={2.5} fill="url(#aG)" dot={false} activeDot={{ r:4 }}/>}
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* ── Custom Month Comparison ─────────────────────────────────────────── */}
      <MonthComparisonCard data={data} stdDays={stdDays}/>

      {/* ── Day-Normalisation explainer + distortion cards ─────────────────── */}
      <div style={{ background:"linear-gradient(135deg,#EFF6FF 0%,#F0FDF4 100%)", borderRadius:14,
        padding:"18px 22px", border:`1px solid ${T.border}` }}>
        <div style={{ display:"flex", alignItems:"flex-start", gap:14 }}>
          <div style={{ fontSize:22, flexShrink:0 }}>⚖️</div>
          <div style={{ flex:1 }}>
            <div style={{ fontSize:14, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif", marginBottom:5 }}>
              Apples-to-Apples: Day-Normalised Trail Analysis
            </div>
            <div style={{ fontSize:12, color:T.muted, lineHeight:1.65, marginBottom:10 }}>
              Lenders calculate trail on a <strong style={{color:T.text}}>daily accrual basis</strong>.
              A 31-day month earns <strong style={{color:T.teal}}>~3.3% more</strong> than a 30-day month purely from the calendar.
              February (28 days) earns <strong style={{color:T.red}}>~6.7% less</strong> than a 30-day month.
              This section normalises every month to a <strong style={{color:T.text}}>{stdDays}-day standard</strong> so you can measure true portfolio growth.
            </div>
                        <div style={{ display:"flex", alignItems:"center", gap:8, fontSize:12 }}>
              <span style={{ color:T.muted }}>Standard basis:</span>
              {[30,31].map(d=>(
                <button key={d} onClick={()=>setStdDays(d)}
                  style={{ padding:"4px 14px", borderRadius:20, fontSize:12, fontWeight:stdDays===d?700:400,
                    border:`1.5px solid ${stdDays===d?T.teal:T.border}`,
                    background:stdDays===d?T.teal:"transparent", color:stdDays===d?"#fff":T.muted,
                    cursor:"pointer", fontFamily:"inherit" }}>
                  {d} days
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Month Distortion Analyser — interactive ─────────────────────── */}
      <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, overflow:"hidden" }}>

        {/* Header + mode controls */}
        <div style={{ padding:"16px 20px", borderBottom:`1px solid ${T.border}`, display:"flex",
          justifyContent:"space-between", alignItems:"center", flexWrap:"wrap", gap:10 }}>
          <div>
            <div style={{ fontSize:14, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>Month Distortion Analyser</div>
            <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>
              Choose how months are selected — calendar noise vs true portfolio growth
            </div>
          </div>
          <div style={{ display:"flex", gap:7 }}>
            {[["top3","Top 3 Distorted"],["all","All Months"],["pick","Pick Months"]].map(([v,lb])=>(
              <button key={v} onClick={()=>{setDistortMode(v);if(v!=="pick")setPickedMonths([]);}}
                style={{ padding:"6px 13px", borderRadius:20, fontSize:12, fontWeight:distortMode===v?700:400,
                  border:`1.5px solid ${distortMode===v?T.teal:T.border}`,
                  background:distortMode===v?`${T.teal}14`:T.bg,
                  color:distortMode===v?T.teal:T.muted, cursor:"pointer", fontFamily:"inherit" }}>
                {lb}
              </button>
            ))}
          </div>
        </div>

        {/* Pick-month pills */}
        {distortMode==="pick" && (
          <div style={{ padding:"12px 20px", borderBottom:`1px solid ${T.border}`, background:T.bg,
            display:"flex", alignItems:"center", gap:10, flexWrap:"wrap" }}>
            <span style={{ fontSize:11, color:T.muted }}>Select up to 4 months:</span>
            {allRealFull.map(d=>{
              const sel = pickedMonths.includes(d.fullLabel);
              const distCol = d.distortion==null?"#94A3B8":d.distortion>3?T.red:d.distortion<-3?T.green:T.gold;
              return (
                <button key={d.fullLabel} onClick={()=>togglePick(d.fullLabel)}
                  style={{ padding:"5px 12px", borderRadius:20, fontSize:12, fontWeight:sel?700:400,
                    border:`1.5px solid ${sel?distCol:T.border}`,
                    background:sel?`${distCol}14`:T.surface,
                    color:sel?distCol:T.muted, cursor:"pointer", fontFamily:"inherit",
                    display:"flex", alignItems:"center", gap:5 }}>
                  {d.fullLabel}
                  {d.distortion!=null && (
                    <span style={{ fontSize:10, color:sel?distCol:T.dim }}>
                      {d.distortion>0?"+":""}{d.distortion}%
                    </span>
                  )}
                </button>
              );
            })}
            {pickedMonths.length===0 && <span style={{ fontSize:11, color:T.dim }}>No months selected yet</span>}
          </div>
        )}

        {/* Cards area */}
        <div style={{ padding:"16px 20px" }}>
          {displayMonths.length===0 ? (
            <div style={{ textAlign:"center", padding:"32px", color:T.muted, fontSize:13 }}>
              {distortMode==="pick" ? "Select months above to analyse them" : "No distortion data available"}
            </div>
          ) : (
            <div style={{ display:"flex", gap:14, overflowX:"auto", paddingBottom:4 }}>
              {displayMonths.map((d,i)=>{
                const under     = (d.distortion||0) < 0;
                const col       = (d.distortion||0) > 0 ? T.green : (d.distortion||0) < 0 ? T.red : T.muted;
                const fullLbl   = d.fullLabel || MONTH_OPTIONS.find(mo=>mo.startsWith(d.m)) || `${d.m} 2025`;
                const distAbs   = Math.round(Math.abs(d.norm - d.gross));
                const isBaseline= d.distortion===0 || d.distortion==null;
                const explain   = isBaseline ? `${d.m} matches the ${stdDays}-day baseline — no calendar distortion`
                  : under ? `${d.m} had fewer days (${d.days}d) — true growth was ${Math.abs(d.distortion)}% stronger than it appeared`
                  : `${d.m} had more days (${d.days}d) — trail was ${Math.abs(d.distortion)}% inflated vs a ${stdDays}-day month`;
                return (
                  <div key={fullLbl} style={{ flex:"0 0 280px", background:isBaseline?T.bg:(d.distortion||0)>0?"#ECFDF5":(d.distortion||0)<0?"#FEF2F2":T.bg,
                    border:`1px solid ${isBaseline?T.border:col+"40"}`, borderRadius:12, padding:"16px 18px",
                    display:"flex", flexDirection:"column", gap:0 }}>

                    {/* Card header */}
                    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:8 }}>
                      <span style={{ fontSize:11, fontWeight:700, color:isBaseline?T.muted:col,
                        textTransform:"uppercase", letterSpacing:"0.05em" }}>
                        {isBaseline ? "BASELINE =" : (d.distortion||0)>0 ? "CALENDAR BOOST ↑" : "ADJUSTED DOWN ↓"}
                      </span>
                      <span style={{ fontSize:10, background:"white", color:T.muted, padding:"2px 7px",
                        borderRadius:20, border:`1px solid ${T.border}` }}>{d.days} days</span>
                    </div>

                    <div style={{ fontSize:20, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif", marginBottom:10 }}>
                      {fullLbl}
                    </div>

                    {/* Stats grid */}
                    <div style={{ display:"flex", gap:10, marginBottom:10 }}>
                      <div style={{ flex:1, background:"white", borderRadius:7, padding:"8px 10px" }}>
                        <div style={{ fontSize:9.5, color:T.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:3 }}>Actual MoM</div>
                        <div style={{ fontSize:14, fontWeight:700, color:d.actMoM!=null?(d.actMoM>=0?T.green:T.red):T.dim }}>
                          {d.actMoM!=null?`${d.actMoM>=0?"+":""}${d.actMoM}%`:"—"}
                        </div>
                      </div>
                      <div style={{ flex:1, background:"white", borderRadius:7, padding:"8px 10px" }}>
                        <div style={{ fontSize:9.5, color:T.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:3 }}>Day-Adj MoM</div>
                        <div style={{ fontSize:14, fontWeight:700, color:d.nrmMoM!=null?(d.nrmMoM>=0?T.green:T.red):T.dim }}>
                          {d.nrmMoM!=null?`${d.nrmMoM>=0?"+":""}${d.nrmMoM}%`:"—"}
                        </div>
                      </div>
                      <div style={{ flex:1, background:"white", borderRadius:7, padding:"8px 10px" }}>
                        <div style={{ fontSize:9.5, color:T.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:3 }}>Distortion</div>
                        <div style={{ fontSize:14, fontWeight:700, color:isBaseline?T.muted:col }}>
                          {isBaseline ? "None" : `${(d.distortion||0)>=0?"+":""}${d.distortion}%`}
                        </div>
                      </div>
                    </div>

                    {/* Trail figures */}
                    <div style={{ display:"flex", gap:8, marginBottom:10 }}>
                      <div style={{ flex:1, background:"white", borderRadius:7, padding:"8px 10px" }}>
                        <div style={{ fontSize:9.5, color:T.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:3 }}>Gross Trail</div>
                        <div style={{ fontSize:12, fontWeight:700, color:T.text }}>${d.gross.toFixed(2)}</div>
                      </div>
                      <div style={{ flex:1, background:"white", borderRadius:7, padding:"8px 10px" }}>
                        <div style={{ fontSize:9.5, color:T.muted, textTransform:"uppercase", letterSpacing:"0.05em", marginBottom:3 }}>Day-Adj ({stdDays}d)</div>
                        <div style={{ fontSize:12, fontWeight:700, color:T.purple }}>${d.norm.toLocaleString()}</div>
                      </div>
                    </div>

                    {/* Explanation */}
                    <div style={{ fontSize:11, color:T.muted, lineHeight:1.5, marginBottom:12 }}>
                      {explain}.
                      {!isBaseline && distAbs > 0 && (
                        <> Calendar effect: <strong style={{color:col}}>{under?"-":"+"}${distAbs}</strong></>
                      )}
                    </div>

                    {/* Action buttons */}
                    <div style={{ display:"flex", gap:7, marginTop:"auto" }}>
                      <button
                        onClick={()=>{
                          const mFull = fullLbl;
                          // Copy the period to clipboard as a search hint
                          navigator.clipboard?.writeText(mFull).catch(()=>{});
                        }}
                        style={{ flex:1, padding:"7px 0", borderRadius:7, border:`1px solid ${T.border}`,
                          background:T.bg, color:T.muted, fontSize:11, fontWeight:600, cursor:"pointer",
                          fontFamily:"inherit", display:"flex", alignItems:"center", justifyContent:"center", gap:4 }}>
                        📋 Copy Period
                      </button>
                      <button
                        onClick={()=>{
                          const hdrs = "Period,Days,Gross Trail,Day-Adj,Daily Rate,Actual MoM,Day-Adj MoM,Distortion";
                          const row  = `${fullLbl},${d.days},$${d.gross.toFixed(2)},$${d.norm},$${d.perDay}/day,${d.actMoM!=null?d.actMoM+"%":"—"},${d.nrmMoM!=null?d.nrmMoM+"%":"—"},${d.distortion!=null?d.distortion+"%":"—"}`;
                          const blob = new Blob([[hdrs,row].join("\n")],{type:"text/csv"});
                          const a = Object.assign(document.createElement("a"),{href:URL.createObjectURL(blob),download:`TrailIQ_${d.m}2025.csv`});
                          document.body.appendChild(a); a.click(); document.body.removeChild(a);
                        }}
                        style={{ flex:1, padding:"7px 0", borderRadius:7, border:`1px solid ${T.border}`,
                          background:T.bg, color:T.muted, fontSize:11, fontWeight:600, cursor:"pointer",
                          fontFamily:"inherit", display:"flex", alignItems:"center", justifyContent:"center", gap:4 }}>
                        📥 Export CSV
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

{/* ── Actual vs Day-Normalised chart ──────────────────────────────────── */}
      <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, padding:"20px 22px" }}>
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:16 }}>
          <div>
            <div style={{ fontSize:14, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>Actual vs Day-Normalised Trail — Side by Side</div>
            <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>Dashed purple = what each month earns on a {stdDays}-day basis</div>
          </div>
          <div style={{ display:"flex", gap:14, fontSize:11, color:T.muted }}>
            <div style={{ display:"flex", alignItems:"center", gap:5 }}>
              <div style={{ width:18, height:2, background:T.teal }}/><span>Actual</span>
            </div>
            <div style={{ display:"flex", alignItems:"center", gap:5 }}>
              <div style={{ width:10, height:2, background:T.purple }}/>
              <div style={{ width:4, height:2 }}/>
              <div style={{ width:6,  height:2, background:T.purple }}/>
              <span>Day-Norm ({stdDays}d)</span>
            </div>
          </div>
        </div>
        <ResponsiveContainer width="100%" height={210}>
          <AreaChart data={data} margin={{ top:4, right:4, left:-12, bottom:0 }}>
            <defs>
              <linearGradient id="dnA" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%"  stopColor={T.teal}   stopOpacity={0.15}/>
                <stop offset="95%" stopColor={T.teal}   stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid stroke="rgba(0,0,0,0.05)" vertical={false}/>
            <XAxis dataKey="m" tick={{ fill:T.muted, fontSize:11 }} axisLine={false} tickLine={false}/>
            <YAxis tickFormatter={v=>`$${(v/1000).toFixed(1)}k`} tick={{ fill:T.muted, fontSize:11 }}
              axisLine={false} tickLine={false} domain={yDomain}/>
            <Tooltip content={<ChartTip/>}/>
            <Area type="monotone" dataKey="gross" name="Actual Trail" stroke={T.teal}   strokeWidth={2.5} fill="url(#dnA)" dot={false} activeDot={{ r:4 }}/>
            <Area type="monotone" dataKey="norm"  name={`Day-Norm (${stdDays}d)`} stroke={T.purple} strokeWidth={2} strokeDasharray="5 3" fill="none" dot={false} activeDot={{ r:4 }}/>
          </AreaChart>
        </ResponsiveContainer>
        <div style={{ marginTop:10, padding:"9px 13px", background:`${T.blue}07`, borderRadius:8, fontSize:11, color:T.muted, lineHeight:"1.6" }}>
          💡 <strong style={{ color:T.text }}>What to look for:</strong>{" "}
          When the purple (day-normalised) line is <strong style={{ color:T.purple }}>above</strong> the teal, the month was stronger than it appeared due to fewer days.
          When it is <strong style={{ color:T.teal }}>below</strong>, the month was boosted by extra days.
          <strong> February and July</strong> are the most notable examples in your portfolio.
        </div>
      </div>

      {/* ── Full period table ────────────────────────────────────────────────── */}
      <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, padding:"20px 22px" }}>
        <div style={{ fontSize:14, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif", marginBottom:4 }}>Full Period Apples-to-Apples Table</div>
        <div style={{ fontSize:11, color:T.muted, marginBottom:14 }}>All {realData.length} RCTI periods normalised to {stdDays} days</div>
        <table style={{ width:"100%", borderCollapse:"collapse" }}>
          <thead>
            <tr style={{ background:T.bg }}>
              {["Period","Days","Gross Trail","Day-Norm","Daily Rate","Actual MoM","Day-Adj MoM","Distortion","Note"].map(h=>(
                <th key={h} style={{ padding:"8px 10px", fontSize:10, fontWeight:700, color:T.muted, textAlign:"left",
                  textTransform:"uppercase", letterSpacing:"0.05em", borderBottom:`2px solid ${T.border}` }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {realData.map((d,i)=>{
              const under = (d.distortion||0) < 0;
              const col   = (d.distortion||0) > 0 ? T.green : (d.distortion||0) < 0 ? T.red : T.muted;
              const mo    = MONTH_OPTIONS.find(mo=>mo.startsWith(d.m)) || d.m;
              return (
                <tr key={i} style={{ borderBottom:`1px solid ${T.border}` }}
                  onMouseEnter={e=>e.currentTarget.style.background=T.surfaceHi}
                  onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                  <td style={{ padding:"9px 10px", fontSize:12, fontWeight:600, color:T.text }}>{mo}</td>
                  <td style={{ padding:"9px 10px", fontSize:12, color:T.muted }}>{d.days}</td>
                  <td style={{ padding:"9px 10px", fontSize:12, fontWeight:600, color:T.text }}>${d.gross.toFixed(2)}</td>
                  <td style={{ padding:"9px 10px", fontSize:12, color:T.purple }}>${d.norm.toLocaleString()}</td>
                  <td style={{ padding:"9px 10px", fontSize:12, color:T.muted }}>${d.perDay}/day</td>
                  <td style={{ padding:"9px 10px", fontSize:12, color:d.actMoM==null?T.dim:d.actMoM>=0?T.green:T.red }}>
                    {d.actMoM!=null ? `${d.actMoM>=0?"+":""}${d.actMoM}%` : "—"}
                  </td>
                  <td style={{ padding:"9px 10px", fontSize:12, color:d.nrmMoM==null?T.dim:d.nrmMoM>=0?T.green:T.red }}>
                    {d.nrmMoM!=null ? `${d.nrmMoM>=0?"+":""}${d.nrmMoM}%` : "—"}
                  </td>
                  <td style={{ padding:"9px 10px", fontSize:12, fontWeight:d.distortion?600:400, color:col }}>
                    {d.distortion!=null ? `${d.distortion>=0?"+":""}${d.distortion}%` : "—"}
                  </td>
                  <td style={{ padding:"9px 10px", fontSize:11, color:T.muted }}>
                    {d.distortion==null ? "—" : under ? "True growth higher" : "Calendar boost"}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {/* ── Lender Breakdown ─────────────────────────────────────────────────── */}
      <div style={{ display:"flex", gap:16 }}>

        {/* Concentration pie */}
        <div style={{ flex:1, background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, padding:"20px 22px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
            <div>
              <div style={{ fontSize:14, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>Lender Concentration</div>
              <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>{lenderMonthLabel} · Total: ${totCur.toFixed(2)}</div>
            </div>
          </div>
          <div style={{ display:"flex", gap:6, flexWrap:"wrap", marginBottom:14 }}>
            {RCTI.map(m=>(
              <button key={m} onClick={()=>setLenderMo(m)}
                style={{ padding:"3px 9px", borderRadius:20, fontSize:10, fontWeight:lenderMo===m?700:400, cursor:"pointer", fontFamily:"inherit",
                  border:`1.5px solid ${lenderMo===m?T.teal:T.border}`,
                  background:lenderMo===m?`${T.teal}14`:T.bg,
                  color:lenderMo===m?T.teal:T.muted }}>
                {m.slice(0,3)} {m.slice(-2)}
              </button>
            ))}
          </div>
          <div style={{ display:"flex", gap:16, alignItems:"center" }}>
            <PieChart width={150} height={150}>
              <Pie data={lenderStats} dataKey="trail" nameKey="name" cx={75} cy={75}
                innerRadius={48} outerRadius={68} paddingAngle={2} strokeWidth={0}>
                {lenderStats.map((l,i)=><Cell key={i} fill={l.color}/>)}
              </Pie>
              <Tooltip formatter={v=>`$${Number(v).toFixed(2)}`}
                contentStyle={{ background:"#fff", border:"1px solid rgba(0,0,0,0.1)", borderRadius:8, fontSize:11 }}/>
            </PieChart>
            <div style={{ flex:1, display:"flex", flexDirection:"column", gap:5 }}>
              {lenderStats.map((l,i)=>(
                <div key={i} style={{ display:"flex", alignItems:"center", gap:7, fontSize:12 }}>
                  <div style={{ width:8, height:8, borderRadius:2, background:l.color, flexShrink:0 }}/>
                  <span style={{ color:T.muted, flex:1, overflow:"hidden", textOverflow:"ellipsis", whiteSpace:"nowrap" }}>{l.name}</span>
                  <span style={{ color:l.pct>25?T.red:l.pct>15?T.gold:T.text, fontWeight:600 }}>
                    {l.pct}%{l.pct>25?" ⚠":""}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* MoM Change by Lender */}
        <div style={{ flex:1, background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, padding:"20px 22px" }}>
          <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
            <div>
              <div style={{ fontSize:14, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>MoM Change by Lender</div>
              <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>
                <strong style={{color:T.text}}>{lenderMonthLabel}</strong> vs <strong style={{color:T.text}}>{lenderPrevLabel||"prior period"}</strong>
              </div>
            </div>
          </div>
          <div style={{ display:"flex", flexDirection:"column", gap:7, overflowY:"auto", maxHeight:310 }}>
            {lenderStats.map((l,i)=>{
              const noData  = l.chgPct === null;
              const isStable= !noData && Math.abs(l.chgPct||0) < 0.5;
              const pos     = (l.chgPct||0) >= 0;
              const borderCol = l.isNew?"#22C55E":l.isGone?T.red:isStable?T.border:(l.chgPct&&l.chgPct>0?T.green:l.chgPct&&l.chgPct<0?T.red:T.border);
              // Mini trend sparkline
              const maxT = Math.max(...l.trend3.filter(v=>v>0), 1);
              return (
                <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center",
                  padding:"9px 11px", borderRadius:8, background:T.bg,
                  borderLeft:`3px solid ${borderCol}` }}>
                  <div style={{ display:"flex", alignItems:"center", gap:9 }}>
                    <div style={{ width:22, height:22, borderRadius:6, background:`${l.color}22`,
                      display:"flex", alignItems:"center", justifyContent:"center" }}>
                      <div style={{ width:7, height:7, borderRadius:2, background:l.color }}/>
                    </div>
                    <div>
                      <div style={{ fontSize:12, fontWeight:600, color:T.text }}>{l.name}</div>
                      <div style={{ fontSize:10, color:T.muted }}>
                        {l.count} loans
                        {l.cntChg!==0&&<span style={{color:l.cntChg>0?T.green:T.red,marginLeft:4,fontWeight:600}}>
                          ({l.cntChg>0?"+":""}{l.cntChg} vs {lenderPrevLabel?.slice(0,3)||"prev"})
                        </span>}
                      </div>
                    </div>
                    {/* Mini 3-bar sparkline */}
                    <div style={{ display:"flex", alignItems:"flex-end", gap:2, height:18 }}>
                      {l.trend3.map((v,ti)=>(
                        <div key={ti} style={{ width:5, borderRadius:"2px 2px 0 0",
                          background: ti===l.trend3.length-1 ? l.color : `${l.color}60`,
                          height:`${v>0?Math.max(20,Math.round(v/maxT*100)):4}%` }}/>
                      ))}
                    </div>
                  </div>
                  <div style={{ textAlign:"right" }}>
                    <div style={{ fontSize:12, fontWeight:600, color:T.text }}>${l.trail.toFixed(2)}</div>
                    <div style={{ fontSize:10, display:"flex", alignItems:"center", gap:2, justifyContent:"flex-end",
                      color:l.isNew?"#22C55E":l.isGone?T.red:isStable?T.muted:pos?T.green:T.red }}>
                      {l.isNew ? "🆕 New this period" :
                       l.isGone ? "⚠ No trail this period" :
                       noData ? <span style={{color:T.dim}}>No prior data</span> :
                       isStable ? <span style={{color:T.muted}}>Stable (±{Math.abs(l.chgPct||0).toFixed(1)}%)</span> :
                       <>{pos?<ArrowUpRight size={10}/>:<ArrowDownRight size={10}/>}
                         {l.chgPct>=0?"+":""}{l.chgPct}% (${l.chgAbs>=0?"+":""}{l.chgAbs.toFixed(2)})</>
                      }
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};


const EMPTY_LOAN = () => ({
  id:"", client:"", lender:"", balance:0, trail:0, trailEx:0,
  change:0, status:"active", month:"Aug 2025",
  rctiStart:"01 Aug 2025", rctiEnd:"31 Aug 2025",
  settleDate:"", invoiceDate:""
});

const LoanEditModal = ({ loan, onSave, onDelete, onClose }) => {
  const isNew = !loan;
  const [form, setForm] = useState(loan ? { ...loan } : EMPTY_LOAN());
  const [confirmDel, setConfirmDel] = useState(false);

  const upd = (k, v) => setForm(f => ({ ...f, [k]: v }));

  const LENDER_LIST = [...new Set(LOANS.map(l => l.lender))].sort();
  const MONTHS = ["Feb 2025","Mar 2025","Apr 2025","May 2025","Jun 2025","Jul 2025","Aug 2025"];
  const RCTI_RANGES = {
    "Feb 2025":["01 Feb 2025","28 Feb 2025"], "Mar 2025":["01 Mar 2025","31 Mar 2025"],
    "Apr 2025":["01 Apr 2025","30 Apr 2025"], "May 2025":["01 May 2025","31 May 2025"],
    "Jun 2025":["01 Jun 2025","30 Jun 2025"], "Jul 2025":["01 Jul 2025","31 Jul 2025"],
    "Aug 2025":["01 Aug 2025","31 Aug 2025"],
  };

  const handleMonthChange = m => {
    const [s,e] = RCTI_RANGES[m] || ["",""];
    setForm(f => ({ ...f, month:m, rctiStart:s, rctiEnd:e }));
  };

  const handleSave = () => {
    if (!form.id.trim()) { alert("Account ID is required"); return; }
    onSave({ ...form, balance:+form.balance||0, trail:+form.trail||0, trailEx:+form.trailEx||0 });
    onClose();
  };

  const F = ({ label, children, half }) => (
    <div style={{ marginBottom:12, width: half ? "calc(50% - 6px)" : "100%" }}>
      <div style={{ fontSize:10, fontWeight:700, color:T.muted, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:5 }}>{label}</div>
      {children}
    </div>
  );
  const inp = (k, type="text", placeholder="") => (
    <input type={type} value={form[k]||""} placeholder={placeholder}
      onChange={e => upd(k, e.target.value)}
      style={{ width:"100%", padding:"8px 10px", borderRadius:8, border:`1px solid ${T.border}`,
        background:T.bg, color:T.text, fontSize:12, fontFamily:"inherit", outline:"none" }}/>
  );

  return (
    <div style={{ position:"fixed", inset:0, background:"rgba(15,23,42,0.55)", zIndex:300,
      display:"flex", alignItems:"center", justifyContent:"center" }} onClick={onClose}>
      <div style={{ background:"#fff", borderRadius:16, width:560, maxWidth:"calc(100vw - 32px)",
        maxHeight:"90vh", overflowY:"auto", padding:"24px 28px", boxShadow:"0 24px 60px rgba(0,0,0,0.22)" }}
        onClick={e => e.stopPropagation()}>

        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:20 }}>
          <div>
            <div style={{ fontSize:16, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>
              {isNew ? "Add New Loan Record" : "Edit Loan Record"}
            </div>
            {!isNew && <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>ID: {loan.id} · {loan.month}</div>}
          </div>
          <button onClick={onClose} style={{ background:"none", border:"none", cursor:"pointer", color:T.muted }}>
            <X size={18}/>
          </button>
        </div>

        <div style={{ display:"flex", flexWrap:"wrap", gap:"0 12px" }}>
          <F label="RCTI Period" half>
            <select value={form.month} onChange={e => handleMonthChange(e.target.value)}
              style={{ width:"100%", padding:"8px 10px", borderRadius:8, border:`1px solid ${T.border}`,
                background:T.bg, color:T.text, fontSize:12, fontFamily:"inherit", outline:"none" }}>
              {MONTHS.map(m => <option key={m}>{m}</option>)}
            </select>
          </F>
          <F label="Status" half>
            <select value={form.status} onChange={e => upd("status", e.target.value)}
              style={{ width:"100%", padding:"8px 10px", borderRadius:8, border:`1px solid ${T.border}`,
                background:T.bg, color:T.text, fontSize:12, fontFamily:"inherit", outline:"none" }}>
              <option value="active">Active</option>
              <option value="reduced">Reduced</option>
              <option value="missing">Missing</option>
            </select>
          </F>
          <F label="Account ID">  {inp("id","text","e.g. LAI-00295326")} </F>
          <F label="Client Name"> {inp("client","text","e.g. John & Jane Smith")} </F>
          <F label="Lender">
            <select value={form.lender} onChange={e => upd("lender", e.target.value)}
              style={{ width:"100%", padding:"8px 10px", borderRadius:8, border:`1px solid ${T.border}`,
                background:T.bg, color:T.text, fontSize:12, fontFamily:"inherit", outline:"none" }}>
              <option value="">Select lender…</option>
              {LENDER_LIST.map(l => <option key={l}>{l}</option>)}
              <option value="Other">Other (type below)</option>
            </select>
            {form.lender === "Other" && (
              <input type="text" placeholder="Enter lender name…"
                onChange={e => upd("lender", e.target.value)}
                style={{ width:"100%", marginTop:6, padding:"8px 10px", borderRadius:8,
                  border:`1px solid ${T.border}`, background:T.bg, color:T.text, fontSize:12, fontFamily:"inherit", outline:"none" }}/>
            )}
          </F>
          <F label="Loan Balance ($)" half> {inp("balance","number","0")} </F>
          <F label="Trail inc GST ($)" half> {inp("trail","number","0.00")} </F>
          <F label="Trail ex GST ($)" half>  {inp("trailEx","number","0.00")} </F>
          <F label="RCTI Start" half>  {inp("rctiStart","text","01 Aug 2025")} </F>
          <F label="RCTI End" half>    {inp("rctiEnd","text","31 Aug 2025")} </F>
          <F label="Settlement Date" half> {inp("settleDate","text","dd Mon yyyy")} </F>
          <F label="Invoice Date" half>    {inp("invoiceDate","text","dd Mon yyyy")} </F>
        </div>

        <div style={{ display:"flex", gap:10, marginTop:8 }}>
          {!isNew && !confirmDel && (
            <button onClick={() => setConfirmDel(true)}
              style={{ padding:"9px 16px", borderRadius:8, border:`1px solid ${T.red}40`,
                background:`${T.red}08`, color:T.red, fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
              Delete Record
            </button>
          )}
          {confirmDel && (
            <button onClick={() => { onDelete(loan); onClose(); }}
              style={{ padding:"9px 16px", borderRadius:8, border:"none",
                background:T.red, color:"#fff", fontSize:12, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>
              ⚠ Confirm Delete
            </button>
          )}
          <div style={{ flex:1 }}/>
          <button onClick={onClose}
            style={{ padding:"9px 16px", borderRadius:8, border:`1px solid ${T.border}`,
              background:T.bg, color:T.muted, fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
            Cancel
          </button>
          <button onClick={handleSave}
            style={{ padding:"9px 20px", borderRadius:8, border:"none",
              background:T.teal, color:"#fff", fontSize:12, fontWeight:700, cursor:"pointer", fontFamily:"inherit" }}>
            {isNew ? "Add Record" : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
};

const ALL_COLS = [
  { key:"month",       label:"Period",          def:true  },
  { key:"rctiStart",   label:"RCTI Start",       def:true  },
  { key:"rctiEnd",     label:"RCTI End",          def:false },
  { key:"id",          label:"Account ID",       def:true  },
  { key:"client",      label:"Client",           def:true  },
  { key:"lender",      label:"Lender",           def:true  },
  { key:"balance",     label:"Loan Balance",     def:true  },
  { key:"trail",       label:"Trail (inc GST)",  def:true  },
  { key:"trailEx",     label:"Trail (ex GST)",   def:false },
  { key:"settleDate",  label:"Settlement Date",  def:true  },
  { key:"invoiceDate", label:"Invoice Date",     def:true  },
  { key:"status",      label:"Status",           def:true  },
];

const AccountsView = () => {
  const [q,           setQ]           = useState("");
  const [filterStatus,setFilterStatus]= useState("all");
  const [filterLender,setFilterLender]= useState("all");
  const [filterMonth, setFilterMonth] = useState("all");
  const [sortCol,     setSortCol]     = useState("month");
  const [sortDir,     setSortDir]     = useState("asc");
  const [page,        setPage]        = useState(1);
  const [perPage,     setPerPage]     = useState(25);
  const [showFilter,  setShowFilter]  = useState(false);
  const [showColMgr,  setShowColMgr]  = useState(false);
  const [editLoan,    setEditLoan]    = useState(null);   // null=closed, {}=new, loan=edit
  const [isNewLoan,   setIsNewLoan]   = useState(false);
  const [version,     setVersion]     = useState(0);      // force re-render after CRUD
  const [visibleCols, setVisibleCols] = useState(
    Object.fromEntries(ALL_COLS.map(c => [c.key, c.def]))
  );
  const filterRef = useRef(null);
  const colMgrRef = useRef(null);

  useEffect(() => {
    if (!showFilter && !showColMgr) return;
    const h = e => {
      if (filterRef.current && !filterRef.current.contains(e.target)) setShowFilter(false);
      if (colMgrRef.current && !colMgrRef.current.contains(e.target)) setShowColMgr(false);
    };
    setTimeout(() => document.addEventListener("mousedown", h), 0);
    return () => document.removeEventListener("mousedown", h);
  }, [showFilter, showColMgr]);

  useEffect(() => { setPage(1); }, [q, filterStatus, filterLender, filterMonth, sortCol]);

  // ── CRUD handlers ─────────────────────────────────────────────────────────
  const handleSave = (updated) => {
    if (isNewLoan) {
      LOANS.unshift(updated);
    } else {
      const idx = LOANS.findIndex(l => l.id === updated.id && l.month === updated.month);
      if (idx >= 0) LOANS[idx] = updated; else LOANS.unshift(updated);
    }
    setVersion(v => v+1);
  };
  const handleDelete = (loan) => {
    const idx = LOANS.findIndex(l => l.id === loan.id && l.month === loan.month);
    if (idx >= 0) LOANS.splice(idx, 1);
    setVersion(v => v+1);
  };
  const openAdd  = () => { setIsNewLoan(true);  setEditLoan({}); };
  const openEdit = (l) => { setIsNewLoan(false); setEditLoan(l); };

  // ── Filter ────────────────────────────────────────────────────────────────
  const qLow = q.trim().toLowerCase();
  const filtered = LOANS.filter(l => {
    if (filterStatus !== "all" && l.status !== filterStatus) return false;
    if (filterLender !== "all" && l.lender !== filterLender) return false;
    if (filterMonth  !== "all" && l.month  !== filterMonth)  return false;
    if (qLow) {
      const hay = [l.id,l.client,l.lender,l.month,l.rctiStart,l.rctiEnd,l.settleDate,l.invoiceDate]
        .map(v => String(v||"").toLowerCase()).join(" ");
      if (!hay.includes(qLow)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a,b) => {
    let av=a[sortCol], bv=b[sortCol];
    if (sortCol==="trail"||sortCol==="balance"||sortCol==="trailEx"){av=+av||0;bv=+bv||0;}
    else{av=String(av||"");bv=String(bv||"");}
    const cmp = typeof av==="number" ? av-bv : av.localeCompare(bv);
    return sortDir==="asc" ? cmp : -cmp;
  });

  const totalPages = Math.max(1, Math.ceil(sorted.length / perPage));
  const safePage   = Math.min(page, totalPages);
  const pageRows   = sorted.slice((safePage-1)*perPage, safePage*perPage);

  const pageNums = () => {
    const nums=[]; const delta=2;
    for(let i=1;i<=totalPages;i++){
      if(i===1||i===totalPages||(i>=safePage-delta&&i<=safePage+delta)) nums.push(i);
      else if(nums[nums.length-1]!=="…") nums.push("…");
    }
    return nums;
  };

  const handleSort = col => {
    if(sortCol===col) setSortDir(d=>d==="asc"?"desc":"asc");
    else{setSortCol(col);setSortDir("asc");}
  };

  const visibleList = ALL_COLS.filter(c => visibleCols[c.key]);
  const lenderList  = ["all",...new Set(LOANS.map(l=>l.lender)).add&&Array.from(new Set(LOANS.map(l=>l.lender))).sort()];
  const monthList   = ["all","Feb 2025","Mar 2025","Apr 2025","May 2025","Jun 2025","Jul 2025","Aug 2025"];
  const activeFilters = (filterStatus!=="all"?1:0)+(filterLender!=="all"?1:0)+(filterMonth!=="all"?1:0);

  const handleExport = () => {
    const hdrs = [...visibleList.map(c=>c.label),"Actions"];
    const rows = sorted.map(l => visibleList.map(c => {
      const v = l[c.key];
      return typeof v==="string"&&v.includes(",") ? `"${v}"` : (v||"");
    }).join(","));
    const blob = new Blob([[hdrs.join(","), ...rows].join("\n")],{type:"text/csv"});
    const a = Object.assign(document.createElement("a"),{href:URL.createObjectURL(blob),download:"TrailIQ_Loans.csv"});
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };

  const td = (extra={}) => ({ padding:"9px 11px", fontSize:12, borderBottom:`1px solid ${T.border}`, whiteSpace:"nowrap", ...extra });
  const thS = (col) => ({
    padding:"9px 11px", fontSize:10, fontWeight:700,
    color:sortCol===col?T.teal:T.muted, textTransform:"uppercase", letterSpacing:"0.05em",
    background:T.bg, cursor:"pointer", whiteSpace:"nowrap", userSelect:"none",
    borderBottom:`2px solid ${T.border}`,
  });

  const renderCell = (l, col) => {
    switch(col) {
      case "month":       return <span style={{background:"#EFF6FF",color:"#1D4ED8",padding:"2px 8px",borderRadius:20,fontSize:10,fontWeight:700}}>{l.month}</span>;
      case "rctiStart":   return <span style={{color:T.muted}}>{l.rctiStart||"—"}</span>;
      case "rctiEnd":     return <span style={{color:T.muted}}>{l.rctiEnd||"—"}</span>;
      case "id":          return <span style={{fontFamily:"monospace",fontSize:11,color:T.muted}}>{l.id}</span>;
      case "client":      return <span style={{fontWeight:500,color:T.text}}>{l.client}</span>;
      case "lender":      return <span style={{color:T.muted}}>{l.lender}</span>;
      case "balance":     return <span style={{color:T.text}}>{l.balance>0?`$${Number(l.balance).toLocaleString()}`:"—"}</span>;
      case "trail":       return <span style={{fontWeight:600,color:l.trail>0?T.green:T.red}}>{l.trail>0?`$${Number(l.trail).toFixed(2)}`:"—"}</span>;
      case "trailEx":     return <span style={{color:T.muted}}>{l.trailEx>0?`$${Number(l.trailEx).toFixed(2)}`:"—"}</span>;
      case "settleDate":  return <span style={{color:T.muted}}>{l.settleDate||"—"}</span>;
      case "invoiceDate": return <span style={{color:T.muted}}>{l.invoiceDate||"—"}</span>;
      case "status":      return <StatusPill status={l.status}/>;
      default: return null;
    }
  };

  const btnStyle = (active, color=T.teal) => ({
    display:"flex", alignItems:"center", gap:6, padding:"9px 13px",
    background: active?`${color}12`:T.surface, border:`1px solid ${active?color:T.border}`,
    borderRadius:8, color:active?color:T.muted, fontSize:12,
    fontWeight:active?700:400, cursor:"pointer", fontFamily:"inherit",
  });

  return (
    <div style={{display:"flex",flexDirection:"column",gap:10,height:"100%"}}>

      {/* ── Toolbar ─────────────────────────────────────────────────────────── */}
      <div style={{display:"flex",gap:8,alignItems:"center",flexShrink:0,flexWrap:"wrap"}}>

        {/* Search */}
        <div style={{flex:1,minWidth:200,position:"relative"}}>
          <Search size={13} style={{position:"absolute",left:11,top:"50%",transform:"translateY(-50%)",color:T.muted,pointerEvents:"none"}}/>
          <input value={q} onChange={e=>setQ(e.target.value)}
            placeholder="Search account ID, client, lender, date…"
            style={{width:"100%",background:T.surface,border:`1px solid ${q?T.teal:T.border}`,
              borderRadius:8,padding:"9px 30px 9px 32px",fontSize:13,color:T.text,outline:"none",fontFamily:"inherit"}}/>
          {q&&<button onClick={()=>setQ("")}
            style={{position:"absolute",right:9,top:"50%",transform:"translateY(-50%)",background:"none",border:"none",cursor:"pointer",color:T.muted}}>
            <X size={13}/></button>}
        </div>

        {/* Filters */}
        <div style={{position:"relative"}} ref={filterRef}>
          <button onClick={()=>setShowFilter(s=>!s)} style={btnStyle(showFilter||activeFilters>0, T.purple)}>
            <Filter size={12}/> Filters
            {activeFilters>0&&<span style={{background:T.purple,color:"#fff",borderRadius:"50%",width:16,height:16,fontSize:10,fontWeight:700,display:"inline-flex",alignItems:"center",justifyContent:"center"}}>{activeFilters}</span>}
          </button>
          {showFilter&&(
            <div style={{position:"absolute",top:"calc(100% + 6px)",left:0,width:300,background:"#fff",
              border:`1px solid ${T.border}`,borderRadius:12,boxShadow:"0 8px 28px rgba(0,0,0,0.12)",zIndex:100,padding:16}}>
              <div style={{marginBottom:14}}>
                <div style={{fontSize:10,fontWeight:700,color:T.muted,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:7}}>Status</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  {[["all","All"],["active","Active"],["reduced","Reduced"],["missing","Missing"]].map(([v,lb])=>(
                    <button key={v} onClick={()=>setFilterStatus(v)}
                      style={{padding:"4px 11px",borderRadius:20,fontSize:12,fontWeight:filterStatus===v?700:400,cursor:"pointer",fontFamily:"inherit",
                        border:`1.5px solid ${filterStatus===v?T.teal:T.border}`,
                        background:filterStatus===v?`${T.teal}14`:"transparent",
                        color:filterStatus===v?T.teal:T.muted}}>{lb}</button>
                  ))}
                </div>
              </div>
              <div style={{marginBottom:14}}>
                <div style={{fontSize:10,fontWeight:700,color:T.muted,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:7}}>RCTI Period</div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  {monthList.map(m=>(
                    <button key={m} onClick={()=>setFilterMonth(m)}
                      style={{padding:"4px 11px",borderRadius:20,fontSize:12,fontWeight:filterMonth===m?700:400,cursor:"pointer",fontFamily:"inherit",
                        border:`1.5px solid ${filterMonth===m?T.blue:T.border}`,
                        background:filterMonth===m?`${T.blue}14`:"transparent",
                        color:filterMonth===m?T.blue:T.muted}}>{m==="all"?"All Periods":m}</button>
                  ))}
                </div>
              </div>
              <div style={{marginBottom:activeFilters>0?14:0}}>
                <div style={{fontSize:10,fontWeight:700,color:T.muted,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:7}}>Lender</div>
                <select value={filterLender} onChange={e=>setFilterLender(e.target.value)}
                  style={{width:"100%",padding:"7px 10px",borderRadius:8,border:`1px solid ${T.border}`,background:T.surface,color:T.text,fontSize:12,fontFamily:"inherit",outline:"none"}}>
                  {["all",...Array.from(new Set(LOANS.map(l=>l.lender))).sort()].map(l=><option key={l} value={l}>{l==="all"?"All Lenders":l}</option>)}
                </select>
              </div>
              {activeFilters>0&&<button onClick={()=>{setFilterStatus("all");setFilterLender("all");setFilterMonth("all");}}
                style={{width:"100%",padding:"8px",borderRadius:8,border:`1px solid ${T.border}`,background:T.bg,color:T.muted,fontSize:12,fontFamily:"inherit",cursor:"pointer"}}>
                Clear all filters</button>}
            </div>
          )}
        </div>

        {/* Column Manager */}
        <div style={{position:"relative"}} ref={colMgrRef}>
          <button onClick={()=>setShowColMgr(s=>!s)} style={btnStyle(showColMgr)}>
            <Settings size={12}/> Columns
          </button>
          {showColMgr&&(
            <div style={{position:"absolute",top:"calc(100% + 6px)",right:0,width:260,background:"#fff",
              border:`1px solid ${T.border}`,borderRadius:12,boxShadow:"0 8px 28px rgba(0,0,0,0.12)",zIndex:100,padding:14}}>
              <div style={{fontSize:11,fontWeight:700,color:T.muted,textTransform:"uppercase",letterSpacing:"0.06em",marginBottom:10}}>Show / Hide Columns</div>
              {ALL_COLS.map(col=>(
                <label key={col.key} style={{display:"flex",alignItems:"center",gap:10,padding:"5px 0",cursor:"pointer",borderBottom:`1px solid ${T.border}`}}>
                  <div onClick={()=>setVisibleCols(v=>({...v,[col.key]:!v[col.key]}))}
                    style={{width:18,height:18,borderRadius:5,border:`2px solid ${visibleCols[col.key]?T.teal:T.border}`,
                      background:visibleCols[col.key]?T.teal:"transparent",display:"flex",alignItems:"center",justifyContent:"center",flexShrink:0,cursor:"pointer"}}>
                    {visibleCols[col.key]&&<Check size={11} color="#fff"/>}
                  </div>
                  <span style={{fontSize:12,color:T.text}}>{col.label}</span>
                </label>
              ))}
              <div style={{display:"flex",gap:8,marginTop:10}}>
                <button onClick={()=>setVisibleCols(Object.fromEntries(ALL_COLS.map(c=>[c.key,true])))}
                  style={{flex:1,padding:"6px",borderRadius:7,border:`1px solid ${T.border}`,background:T.bg,color:T.muted,fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>Show all</button>
                <button onClick={()=>setVisibleCols(Object.fromEntries(ALL_COLS.map(c=>[c.key,c.def])))}
                  style={{flex:1,padding:"6px",borderRadius:7,border:`1px solid ${T.border}`,background:T.bg,color:T.muted,fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>Reset</button>
              </div>
            </div>
          )}
        </div>

        {/* Add Loan */}
        <button onClick={openAdd}
          style={{display:"flex",alignItems:"center",gap:6,padding:"9px 14px",background:T.teal,border:"none",borderRadius:8,color:"#fff",fontSize:12,fontWeight:700,cursor:"pointer",fontFamily:"inherit"}}>
          + Add Loan
        </button>

        {/* Export */}
        <button onClick={handleExport} style={btnStyle(false)}>
          <Download size={12}/> Export
        </button>
      </div>

      {/* ── Results info ─────────────────────────────────────────────────────── */}
      <div style={{fontSize:12,color:T.muted,flexShrink:0}}>
        {q||activeFilters>0
          ? <><strong style={{color:T.text}}>{filtered.length}</strong> result{filtered.length!==1?"s":""} {q?`for "${q}"`:"matching filters"}</>
          : <><strong style={{color:T.text}}>{LOANS.length}</strong> loan records across 7 RCTI periods</>
        }
        {" · "}Showing <strong style={{color:T.text}}>{visibleList.length}</strong> of {ALL_COLS.length} columns
      </div>

      {/* ── Table ────────────────────────────────────────────────────────────── */}
      <div style={{flex:1,overflow:"auto",background:T.surface,border:`1px solid ${T.border}`,borderRadius:12}}>
        <table style={{width:"100%",borderCollapse:"collapse",minWidth:600}}>
          <thead>
            <tr>
              {visibleList.map(col=>(
                <th key={col.key} onClick={()=>handleSort(col.key)} style={thS(col.key)}>
                  {col.label}
                  <span style={{marginLeft:3,fontSize:9,color:sortCol===col.key?T.teal:T.dim}}>
                    {sortCol===col.key?(sortDir==="asc"?"↑":"↓"):"↕"}
                  </span>
                </th>
              ))}
              <th style={{...thS("_actions"),cursor:"default"}}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {pageRows.length===0?(
              <tr><td colSpan={visibleList.length+1} style={{padding:"40px 20px",textAlign:"center",color:T.muted,fontSize:13}}>
                No records match{q?` "${q}"`:" the current filters"}.{" "}
                <button onClick={()=>{setQ("");setFilterStatus("all");setFilterLender("all");setFilterMonth("all");}}
                  style={{color:T.teal,background:"none",border:"none",cursor:"pointer",fontSize:13,fontFamily:"inherit",textDecoration:"underline"}}>Clear all</button>
              </td></tr>
            ):pageRows.map((l,i)=>(
              <tr key={`${l.id}-${l.month}-${i}`}
                onMouseEnter={e=>e.currentTarget.style.background=T.surfaceHi}
                onMouseLeave={e=>e.currentTarget.style.background="transparent"}>
                {visibleList.map(col=>(
                  <td key={col.key} style={td()}>{renderCell(l,col.key)}</td>
                ))}
                <td style={td({whiteSpace:"nowrap"})}>
                  <div style={{display:"flex",gap:6}}>
                    <button onClick={()=>openEdit(l)}
                      style={{padding:"4px 10px",borderRadius:6,border:`1px solid ${T.border}`,background:T.bg,color:T.muted,fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>
                      ✏ Edit
                    </button>
                    <button onClick={()=>{if(window.confirm(`Delete this record for ${l.client}?`)){handleDelete(l);}}}
                      style={{padding:"4px 10px",borderRadius:6,border:`1px solid ${T.red}40`,background:`${T.red}08`,color:T.red,fontSize:11,cursor:"pointer",fontFamily:"inherit"}}>
                      🗑
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* ── Pagination ───────────────────────────────────────────────────────── */}
      <div style={{display:"flex",alignItems:"center",justifyContent:"space-between",flexShrink:0,paddingTop:8,borderTop:`1px solid ${T.border}`,flexWrap:"wrap",gap:8}}>
        <div style={{display:"flex",alignItems:"center",gap:7,fontSize:12,color:T.muted}}>
          <span>Show</span>
          {[10,25,50,100].map(n=>(
            <button key={n} onClick={()=>{setPerPage(n);setPage(1);}}
              style={{padding:"4px 10px",borderRadius:6,fontSize:12,fontFamily:"inherit",cursor:"pointer",
                border:`1px solid ${perPage===n?T.teal:T.border}`,
                background:perPage===n?`${T.teal}14`:T.surface,
                color:perPage===n?T.teal:T.muted,fontWeight:perPage===n?700:400}}>{n}</button>
          ))}
          <span>per page · <strong style={{color:T.text}}>{sorted.length}</strong> total</span>
        </div>
        {totalPages>1&&(
          <div style={{display:"flex",alignItems:"center",gap:4}}>
            {["«","‹"].map((s,i)=>(
              <button key={s} onClick={()=>setPage(i===0?1:p=>Math.max(1,p-1))} disabled={safePage===1}
                style={{padding:"4px 8px",borderRadius:6,border:`1px solid ${T.border}`,background:T.surface,color:safePage===1?T.dim:T.muted,cursor:safePage===1?"default":"pointer",fontSize:12}}>{s}</button>
            ))}
            {pageNums().map((n,i)=>(
              <button key={i} onClick={()=>typeof n==="number"&&setPage(n)} disabled={n==="…"}
                style={{padding:"4px 9px",borderRadius:6,fontSize:12,fontFamily:"inherit",
                  border:`1px solid ${n===safePage?T.teal:T.border}`,
                  background:n===safePage?T.teal:T.surface,
                  color:n===safePage?"#fff":n==="…"?T.dim:T.muted,
                  fontWeight:n===safePage?700:400,cursor:n==="…"?"default":"pointer"}}>{n}</button>
            ))}
            {["›","»"].map((s,i)=>(
              <button key={s} onClick={()=>setPage(i===0?p=>Math.min(totalPages,p+1):totalPages)} disabled={safePage===totalPages}
                style={{padding:"4px 8px",borderRadius:6,border:`1px solid ${T.border}`,background:T.surface,color:safePage===totalPages?T.dim:T.muted,cursor:safePage===totalPages?"default":"pointer",fontSize:12}}>{s}</button>
            ))}
          </div>
        )}
        <div style={{fontSize:12,color:T.muted}}>
          Page <strong style={{color:T.text}}>{safePage}</strong> of <strong style={{color:T.text}}>{totalPages}</strong>
          {" · "}<strong style={{color:T.text}}>{(safePage-1)*perPage+1}–{Math.min(safePage*perPage,sorted.length)}</strong>
        </div>
      </div>

      {/* ── Edit / Add Modal ─────────────────────────────────────────────────── */}
      {editLoan !== null && (
        <LoanEditModal
          loan={isNewLoan ? null : editLoan}
          onSave={handleSave}
          onDelete={handleDelete}
          onClose={() => setEditLoan(null)}
        />
      )}
    </div>
  );
};


const AlertsView = ({ dismissed, onDismiss }) => {
  const [filter, setFilter] = useState("all");
  const tabs = [
    { key:"all",    label:"All",   count: ALERTS.filter(a => !dismissed.has(a.id)).length },
    { key:"high",   label:"High",   count: ALERTS.filter(a => !dismissed.has(a.id) && a.sev==="high").length },
    { key:"medium", label:"Medium", count: ALERTS.filter(a => !dismissed.has(a.id) && a.sev==="medium").length },
    { key:"low",    label:"Info",   count: ALERTS.filter(a => !dismissed.has(a.id) && a.sev==="low").length },
  ];
  const shown = ALERTS
    .filter(a => !dismissed.has(a.id))
    .filter(a => filter === "all" || a.sev === filter);

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      <div style={{ display:"flex", gap:8 }}>
        {tabs.map(t => (
          <button key={t.key} onClick={() => setFilter(t.key)}
            style={{ background:filter===t.key ? "#EDE9FE" : T.surface, border:`1px solid ${filter===t.key ? T.purple : T.border}`, borderRadius:8, padding:"7px 16px", cursor:"pointer", fontSize:12, color:filter===t.key ? T.purple : T.muted, fontWeight:filter===t.key ? 600 : 400, fontFamily:"inherit", transition:"all 0.15s" }}>
            {t.label} <span style={{ opacity:0.6 }}>({t.count})</span>
          </button>
        ))}
      </div>

      {shown.length === 0 && (
        <Card style={{ textAlign:"center", padding:"40px 20px" }}>
          <div style={{ fontSize:28, marginBottom:10 }}>✅</div>
          <div style={{ fontSize:14, fontWeight:600, color:T.text }}>All clear!</div>
          <div style={{ fontSize:12, color:T.muted, marginTop:4 }}>No {filter === "all" ? "" : filter} alerts remaining.</div>
        </Card>
      )}

      <div style={{ display:"flex", flexDirection:"column", gap:12 }}>
        {shown.map(a => (
          <Card key={a.id} style={{ borderLeft:`3px solid ${sevColor(a.sev)}`, padding:"16px 20px" }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
              <div style={{ display:"flex", gap:12, flex:1 }}>
                <AlertTriangle size={16} color={sevColor(a.sev)} style={{ marginTop:2, flexShrink:0 }}/>
                <div>
                  <div style={{ display:"flex", alignItems:"center", gap:8, marginBottom:5 }}>
                    <span style={{ fontSize:14, fontWeight:600, color:T.text }}>{a.title}</span>
                    <SevBadge sev={a.sev}/>
                  </div>
                  <div style={{ fontSize:13, color:T.muted, lineHeight:"1.55" }}>{a.desc}</div>
                  <div style={{ marginTop:10, display:"flex", gap:14, fontSize:12 }}>
                    <span style={{ color:T.muted }}>Lender: <span style={{ color:T.text, fontWeight:500 }}>{a.lender}</span></span>
                    <span style={{ color:T.muted }}>Statement: <span style={{ color:T.text, fontWeight:500 }}>May 2025</span></span>
                  </div>
                </div>
              </div>
              {a.amount != null && (
                <div style={{ textAlign:"right", flexShrink:0, marginLeft:20 }}>
                  <div style={{ fontSize:20, fontWeight:700, color:a.amount > 0 ? T.green : T.red, fontFamily:"Sora,sans-serif" }}>
                    {a.amount > 0 ? "+" : ""}{dollar(a.amount)}
                  </div>
                  <div style={{ fontSize:11, color:T.muted }}>impact</div>
                </div>
              )}
            </div>
            <div style={{ marginTop:14, display:"flex", gap:8 }}>
              <button style={{ fontSize:12, background: a.sev==="high" ? "#FEF2F2" : a.sev==="medium" ? "#FFFBEB" : "#ECFDF5", color:sevColor(a.sev), border:`1px solid ${sevColor(a.sev)}40`, borderRadius:7, padding:"6px 14px", cursor:"pointer", fontWeight:500, fontFamily:"inherit" }}>
                Investigate
              </button>
              <button onClick={() => onDismiss(a.id)}
                style={{ fontSize:12, background:"transparent", color:T.muted, border:`1px solid ${T.border}`, borderRadius:7, padding:"6px 14px", cursor:"pointer", fontFamily:"inherit" }}>
                Dismiss
              </button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────
// AI INSIGHTS VIEW
// ─────────────────────────────────────────────
const InsightsView = ({ dismissed, onDismiss }) => {
  const shown = INSIGHTS.filter(ins => !dismissed.has(ins.id));
  return (
    <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
      <Card style={{ background:"linear-gradient(135deg, #EDE9FE 0%, #ffffff 60%)", borderColor:"#DDD6FE", padding:"18px 22px" }}>
        <div style={{ display:"flex", alignItems:"center", gap:14 }}>
          <div style={{ background:"#DDD6FE", padding:12, borderRadius:10, color:T.purple, display:"flex" }}><Sparkles size={22}/></div>
          <div>
            <div style={{ fontSize:16, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>AI Portfolio Intelligence — May 2025</div>
            <div style={{ fontSize:12, color:T.muted, marginTop:2 }}>{shown.length} insights · Analysis complete · Updated moments ago</div>
          </div>
          <div style={{ marginLeft:"auto", display:"flex", gap:8 }}>
            <div style={{ background:"#FEF2F2", color:T.red,   padding:"3px 10px", borderRadius:20, fontSize:11, fontWeight:700 }}>1 Critical</div>
            <div style={{ background:"#FFFBEB", color:T.gold,  padding:"3px 10px", borderRadius:20, fontSize:11, fontWeight:700 }}>2 Warnings</div>
            <div style={{ background:"#ECFDF5", color:T.green, padding:"3px 10px", borderRadius:20, fontSize:11, fontWeight:700 }}>2 Positive</div>
          </div>
        </div>
      </Card>

      {shown.length === 0 && (
        <Card style={{ textAlign:"center", padding:"40px 20px" }}>
          <div style={{ fontSize:28, marginBottom:10 }}>✅</div>
          <div style={{ fontSize:14, fontWeight:600, color:T.text }}>All insights actioned!</div>
          <div style={{ fontSize:12, color:T.muted, marginTop:4 }}>Check back after uploading your next statement.</div>
        </Card>
      )}

      {shown.map(ins => {
        const p = priConfig[ins.pri];
        return (
          <Card key={ins.id} style={{ borderColor:p.border }}>
            <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:10 }}>
              <div style={{ fontSize:15, fontWeight:600, color:T.text, fontFamily:"Sora,sans-serif", flex:1 }}>{ins.title}</div>
              <span style={{ background:p.bg, color:p.color, fontSize:10, fontWeight:700, padding:"3px 10px", borderRadius:20, marginLeft:14, flexShrink:0, border:`1px solid ${p.border}` }}>{ins.badge}</span>
            </div>
            <div style={{ fontSize:13, color:T.muted, lineHeight:"1.75" }}>{ins.body}</div>
            <div style={{ marginTop:14, display:"flex", gap:8 }}>
              <button style={{ fontSize:12, background:p.bg, color:p.color, border:`1px solid ${p.border}`, borderRadius:7, padding:"6px 14px", cursor:"pointer", fontWeight:500, fontFamily:"inherit" }}>
                Take Action
              </button>
              <button onClick={() => onDismiss(ins.id)}
                style={{ fontSize:12, background:"transparent", color:T.muted, border:`1px solid ${T.border}`, borderRadius:7, padding:"6px 14px", cursor:"pointer", fontFamily:"inherit" }}>
                Dismiss
              </button>
            </div>
          </Card>
        );
      })}
    </div>
  );
};

// ─────────────────────────────────────────────
// REPORTS VIEW — PDF generators (jsPDF)
// ─────────────────────────────────────────────
const REPORT_TYPES = [
  { title:"Monthly Trail Report",    desc:"Full commission analysis with lender breakdown, alerts, and top accounts. Opens & auto-prints.",  icon:<FileText size={22}/>,    c:T.teal,   tag:"PDF" },
  { title:"Portfolio Health Report", desc:"Health score breakdown, risk indicators, metrics, and recommendations.",     icon:<Shield size={22}/>,      c:T.gold,   tag:"PDF" },
  { title:"Lender Analysis Pack",    desc:"Lender-by-lender breakdown with concentration risk and MoM trends.",         icon:<Building2 size={22}/>,   c:T.blue,   tag:"PDF" },
  { title:"Missing Trail Report",    desc:"All detected gaps, clawbacks, anomalies, and unaccounted commissions.",      icon:<AlertTriangle size={22}/>,c:T.red,    tag:"PDF" },
  { title:"YTD Performance Pack",    desc:"12-month trail history, milestone tracking, and growth projection.",         icon:<TrendingUp size={22}/>,  c:T.purple, tag:"PDF" },
  { title:"Data Export",             desc:"Full loan account data with trail history in CSV format.",                   icon:<Download size={22}/>,    c:T.green,  tag:"CSV"  },
];

// ── File download helper ─────────────────────────────────────────────────────
const dlFile = (filename, content, type) => {
  const blob = new Blob([content], { type: type || "text/html;charset=utf-8" });
  const url  = URL.createObjectURL(blob);
  const a    = document.createElement("a");
  a.href = url; a.download = filename;
  document.body.appendChild(a); a.click();
  document.body.removeChild(a); URL.revokeObjectURL(url);
};

// ── Report HTML generators ────────────────────────────────────────────────────
// Each file opens in the browser and auto-triggers the print dialog
// so the user can Save as PDF from the destination picker.
const RPT_MONTHLY  = "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\"><title>TrailIQ \u2014 Monthly Trail Report</title><style>\n* { box-sizing:border-box; margin:0; padding:0; }\nbody { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;\n       background:#f0f2f8; color:#0f172a; }\n.page { max-width:900px; margin:0 auto; padding:40px;\n        background:#fff; min-height:100vh; box-shadow:0 0 40px rgba(0,0,0,.07); }\n.hdr  { color:#fff; padding:24px 28px; border-radius:12px; margin-bottom:28px; }\n.hdr h1 { font-size:20px; font-weight:700; margin-bottom:5px; }\n.hdr .sub { font-size:12.5px; opacity:.88; }\nh2 { font-size:13.5px; font-weight:700; border-bottom:2px solid #eef0f7;\n     padding-bottom:6px; margin:24px 0 11px; color:#0f172a; }\np  { font-size:12.5px; color:#475569; line-height:1.75; margin-bottom:11px; }\ntable { width:100%; border-collapse:collapse; margin:5px 0 16px; font-size:12px; }\nth { background:#f8f9fc; padding:8px 12px; text-align:left; font-size:9.5px;\n     text-transform:uppercase; letter-spacing:.06em; color:#64748b;\n     border-bottom:1px solid #e2e8f0; font-weight:700; }\ntd { padding:8px 12px; border-bottom:1px solid #f1f5f9; }\ntr:last-child td { border-bottom:none; }\n.kpis { display:grid; grid-template-columns:repeat(4,1fr); gap:11px; margin:10px 0 20px; }\n.kpi  { background:#f8f9fc; border-radius:9px; padding:13px;\n        border:1px solid #e2e8f0; text-align:center; }\n.kpi .v { font-size:20px; font-weight:700; line-height:1.2; }\n.kpi .l { font-size:9.5px; color:#64748b; margin-top:3px;\n          text-transform:uppercase; letter-spacing:.05em; }\n.gr { color:#059669; } .rd { color:#dc2626; } .am { color:#d97706; }\n.bl { color:#2563eb; } .pu { color:#7c3aed; } .cy { color:#0891b2; }\n.bge { background:#ecfdf5; color:#059669; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bgr { background:#fef2f2; color:#dc2626; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bga { background:#fffbeb; color:#d97706; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bls { border-left:3px solid; padding:10px 14px; border-radius:0 7px 7px 0; margin-bottom:8px; }\n.bls.hi { border-color:#dc2626; background:#fef2f2; }\n.bls.me { border-color:#d97706; background:#fffbeb; }\n.bls .t { font-size:12.5px; font-weight:700; margin-bottom:3px; }\n.bls .d { font-size:11.5px; color:#64748b; }\n.ft { margin-top:32px; padding-top:14px; border-top:1px solid #e2e8f0;\n      font-size:10.5px; color:#94a3b8; display:flex; justify-content:space-between; }\n.tip { background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px;\n       padding:10px 14px; margin-bottom:20px; font-size:11.5px; color:#1d4ed8;\n       display:flex; align-items:center; gap:8px; }\n@media print {\n  .page { box-shadow:none; padding:20px; }\n  body  { background:#fff; }\n  .tip  { display:none; }\n}\n</style><script>setTimeout(()=>{window.focus();window.print();},600);</script></head><body><div class=\"page\"><div class=\"tip\">&#128438; <strong>Save as PDF:</strong> This report has opened your browser's print dialog. Choose <strong>Save as PDF</strong> as the destination.</div><div class=\"hdr\" style=\"background:linear-gradient(135deg,#0891B2,#2563EB)\"><h1>Monthly Trail Commission Report</h1><div class=\"sub\">James Broker &nbsp;&bull;&nbsp; AFG Aggregator &nbsp;&bull;&nbsp; May 2025</div></div><h2>Executive Summary</h2><p>Trail income for <strong>May 2025</strong> was <strong>$47,230</strong>, a 3.1% increase from $45,800 in April 2025. Net trail after clawbacks: $46,280. The portfolio holds 284 active loan accounts across 7 lenders. Portfolio health score: 74/100 (Good). Three issues require urgent attention.</p><div class=\"kpis\"><div class=\"kpi\"><div class=\"v cy\">$47,230</div><div class=\"l\">Gross Trail</div></div><div class=\"kpi\"><div class=\"v pu\">$46,280</div><div class=\"l\">Net Trail</div></div><div class=\"kpi\"><div class=\"v bl\">284</div><div class=\"l\">Active Accounts</div></div><div class=\"kpi\"><div class=\"v gr\">+3.1%</div><div class=\"l\">MoM Growth</div></div></div><h2>Lender Breakdown</h2><table><tr><th>Lender</th><th>Trail Income</th><th>Loans</th><th>Portfolio %</th><th>MoM Change</th></tr><tr><td><strong>CBA</strong></td><td>$12,840</td><td>68</td><td>27.2%</td><td class=\"gr\">+5.2%</td></tr><tr><td><strong>ANZ</strong></td><td>$9,210</td><td>51</td><td>19.5%</td><td class=\"rd\">-8.3% <span class=\"bgr\">Missing loans</span></td></tr><tr><td><strong>Westpac</strong></td><td>$7,650</td><td>43</td><td>16.2%</td><td class=\"rd\">-18.1%</td></tr><tr><td><strong>NAB</strong></td><td>$6,420</td><td>38</td><td>13.6%</td><td class=\"gr\">+2.9%</td></tr><tr><td><strong>Macquarie</strong></td><td>$4,870</td><td>27</td><td>10.3%</td><td class=\"gr\">+12.4%</td></tr><tr><td><strong>ING</strong></td><td>$3,240</td><td>19</td><td>6.9%</td><td class=\"am\">Clawback -$950</td></tr><tr><td><strong>Others</strong></td><td>$3,000</td><td>38</td><td>6.3%</td><td style=\"color:#64748b\">Stable</td></tr><tr style=\"background:#f8f9fc;font-weight:700\"><td>TOTAL</td><td>$47,230</td><td>284</td><td>100%</td><td class=\"gr\">+3.1%</td></tr></table><h2>Key Alerts</h2><div class=\"bls hi\"><div class=\"t\">&#9888; 3 Loans Missing &mdash; ANZ &nbsp;<span class=\"bgr\">HIGH</span></div><div class=\"d\">Accounts A-3312, A-7741, A-5509 absent from May statement. Monthly impact: -$1,840. Contact ANZ BDM immediately.</div></div><div class=\"bls hi\"><div class=\"t\">&#8629; Clawback Detected &mdash; ING &nbsp;<span class=\"bgr\">HIGH</span></div><div class=\"d\">Upfront commission clawback of $950 recorded against account A-3312. Verify accuracy with ING Broker Support.</div></div><div class=\"bls me\"><div class=\"t\">&#8595; Westpac Trail Down 18% &nbsp;<span class=\"bga\">MEDIUM</span></div><div class=\"d\">Westpac dropped 18% vs April. Possible refinancing activity. Review discharge notices.</div></div><h2>Top 5 Accounts by Trail Income</h2><table><tr><th>Account</th><th>Client</th><th>Lender</th><th>Balance</th><th>Trail/mo</th><th>Status</th></tr><tr><td>A-2201</td><td>Thompson Investments</td><td>Macquarie</td><td>$1,890,000</td><td><strong>$945</strong></td><td><span class=\"bge\">Active</span></td></tr><tr><td>A-1923</td><td>Chen Family Trust</td><td>ANZ</td><td>$1,240,000</td><td><strong>$620</strong></td><td><span class=\"bge\">Active</span></td></tr><tr><td>A-6612</td><td>Nguyen Property Co.</td><td>ANZ</td><td>$1,100,000</td><td><strong>$550</strong></td><td><span class=\"bge\">Active</span></td></tr><tr><td>A-9901</td><td>Fletcher Family Trust</td><td>CBA</td><td>$890,000</td><td><strong>$445</strong></td><td><span class=\"bge\">Active</span></td></tr><tr><td>A-2841</td><td>James &amp; Sarah Mitchell</td><td>CBA</td><td>$842,000</td><td><strong>$421</strong></td><td><span class=\"bge\">Active</span></td></tr></table><div class=\"ft\"><span>Generated by TrailIQ \u2014 May 2025</span><span>Confidential \u2014 For broker use only</span></div></div></body></html>";
const RPT_HEALTH   = "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\"><title>TrailIQ \u2014 Portfolio Health Report</title><style>\n* { box-sizing:border-box; margin:0; padding:0; }\nbody { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;\n       background:#f0f2f8; color:#0f172a; }\n.page { max-width:900px; margin:0 auto; padding:40px;\n        background:#fff; min-height:100vh; box-shadow:0 0 40px rgba(0,0,0,.07); }\n.hdr  { color:#fff; padding:24px 28px; border-radius:12px; margin-bottom:28px; }\n.hdr h1 { font-size:20px; font-weight:700; margin-bottom:5px; }\n.hdr .sub { font-size:12.5px; opacity:.88; }\nh2 { font-size:13.5px; font-weight:700; border-bottom:2px solid #eef0f7;\n     padding-bottom:6px; margin:24px 0 11px; color:#0f172a; }\np  { font-size:12.5px; color:#475569; line-height:1.75; margin-bottom:11px; }\ntable { width:100%; border-collapse:collapse; margin:5px 0 16px; font-size:12px; }\nth { background:#f8f9fc; padding:8px 12px; text-align:left; font-size:9.5px;\n     text-transform:uppercase; letter-spacing:.06em; color:#64748b;\n     border-bottom:1px solid #e2e8f0; font-weight:700; }\ntd { padding:8px 12px; border-bottom:1px solid #f1f5f9; }\ntr:last-child td { border-bottom:none; }\n.kpis { display:grid; grid-template-columns:repeat(4,1fr); gap:11px; margin:10px 0 20px; }\n.kpi  { background:#f8f9fc; border-radius:9px; padding:13px;\n        border:1px solid #e2e8f0; text-align:center; }\n.kpi .v { font-size:20px; font-weight:700; line-height:1.2; }\n.kpi .l { font-size:9.5px; color:#64748b; margin-top:3px;\n          text-transform:uppercase; letter-spacing:.05em; }\n.gr { color:#059669; } .rd { color:#dc2626; } .am { color:#d97706; }\n.bl { color:#2563eb; } .pu { color:#7c3aed; } .cy { color:#0891b2; }\n.bge { background:#ecfdf5; color:#059669; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bgr { background:#fef2f2; color:#dc2626; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bga { background:#fffbeb; color:#d97706; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bls { border-left:3px solid; padding:10px 14px; border-radius:0 7px 7px 0; margin-bottom:8px; }\n.bls.hi { border-color:#dc2626; background:#fef2f2; }\n.bls.me { border-color:#d97706; background:#fffbeb; }\n.bls .t { font-size:12.5px; font-weight:700; margin-bottom:3px; }\n.bls .d { font-size:11.5px; color:#64748b; }\n.ft { margin-top:32px; padding-top:14px; border-top:1px solid #e2e8f0;\n      font-size:10.5px; color:#94a3b8; display:flex; justify-content:space-between; }\n.tip { background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px;\n       padding:10px 14px; margin-bottom:20px; font-size:11.5px; color:#1d4ed8;\n       display:flex; align-items:center; gap:8px; }\n@media print {\n  .page { box-shadow:none; padding:20px; }\n  body  { background:#fff; }\n  .tip  { display:none; }\n}\n</style><script>setTimeout(()=>{window.focus();window.print();},600);</script></head><body><div class=\"page\"><div class=\"tip\">&#128438; <strong>Save as PDF:</strong> This report has opened your browser's print dialog. Choose <strong>Save as PDF</strong> as the destination.</div><div class=\"hdr\" style=\"background:linear-gradient(135deg,#D97706,#EA580C)\"><h1>Portfolio Health Report</h1><div class=\"sub\">James Broker &nbsp;&bull;&nbsp; AFG Aggregator &nbsp;&bull;&nbsp; May 2025</div></div><h2>Overall Health Score &mdash; 74 / 100 (Good)</h2><p>Your portfolio health score for May 2025 is <strong>74/100</strong>, up 2 points from April (72). Strongest metric: Client Retention (91/100). Area for improvement: Lender Diversity (68/100). CBA concentration at 27.2% is the primary risk factor this month.</p><div class=\"kpis\"><div class=\"kpi\"><div class=\"v am\">74</div><div class=\"l\">Overall Score</div></div><div class=\"kpi\"><div class=\"v gr\">+2 pts</div><div class=\"l\">vs Last Month</div></div><div class=\"kpi\"><div class=\"v gr\">91</div><div class=\"l\">Best Metric</div></div><div class=\"kpi\"><div class=\"v rd\">68</div><div class=\"l\">Lowest Metric</div></div></div><h2>Metric Breakdown</h2><table><tr><th>Metric</th><th>Score</th><th>Rating</th><th>Commentary</th></tr><tr><td><strong>Trail Consistency</strong></td><td>82/100</td><td><span class=\"bge\">Good</span></td><td>Stable, consistent growth over the last 6 months.</td></tr><tr><td><strong>Lender Diversity</strong></td><td>68/100</td><td><span class=\"bga\">Fair</span></td><td>CBA at 27.2% exceeds 25% recommended cap. Diversify.</td></tr><tr><td><strong>Client Retention</strong></td><td>91/100</td><td><span class=\"bge\">Excellent</span></td><td>Minimal early repayments. Only 2 accounts with missing trail.</td></tr><tr><td><strong>Clawback Exposure</strong></td><td>71/100</td><td><span class=\"bge\">Good</span></td><td>One clawback ($950 ING) &mdash; within acceptable range.</td></tr><tr><td><strong>Growth Trend</strong></td><td>78/100</td><td><span class=\"bge\">Good</span></td><td>+14.6% over 12 months. $50K milestone approx. 3 months away.</td></tr></table><h2>Risk Indicators</h2><div class=\"bls me\"><div class=\"t\">&#9888; Lender Concentration &mdash; CBA at 27.2%</div><div class=\"d\">Above the recommended 25% single-lender cap. Direct future settlements to ANZ or Macquarie to rebalance.</div></div><div class=\"bls hi\"><div class=\"t\">&#9888; Missing Trail Accounts (2 accounts)</div><div class=\"d\">A-3312 (ING) and A-1847 (NAB) show missing trail. Investigate with respective lenders urgently.</div></div><h2>Recommended Actions</h2><table><tr><th>#</th><th>Action</th><th>Priority</th><th>Est. Impact</th></tr><tr><td>1</td><td>Contact ANZ BDM &mdash; 3 missing accounts (A-3312, A-7741, A-5509)</td><td><span class=\"bgr\">Urgent</span></td><td>+$1,840/mo</td></tr><tr><td>2</td><td>Review Westpac book for refinancing &mdash; A-3847, A-7723</td><td><span class=\"bga\">Medium</span></td><td>Retain trail</td></tr><tr><td>3</td><td>Direct next 3 settlements to non-CBA lenders</td><td><span class=\"bga\">Medium</span></td><td>Reduce risk</td></tr><tr><td>4</td><td>Verify ING clawback accuracy for account A-3312</td><td><span class=\"bga\">Medium</span></td><td>Recover $950</td></tr></table><div class=\"ft\"><span>Generated by TrailIQ \u2014 May 2025</span><span>Confidential \u2014 For broker use only</span></div></div></body></html>";
const RPT_LENDERS  = "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\"><title>TrailIQ \u2014 Lender Analysis Pack</title><style>\n* { box-sizing:border-box; margin:0; padding:0; }\nbody { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;\n       background:#f0f2f8; color:#0f172a; }\n.page { max-width:900px; margin:0 auto; padding:40px;\n        background:#fff; min-height:100vh; box-shadow:0 0 40px rgba(0,0,0,.07); }\n.hdr  { color:#fff; padding:24px 28px; border-radius:12px; margin-bottom:28px; }\n.hdr h1 { font-size:20px; font-weight:700; margin-bottom:5px; }\n.hdr .sub { font-size:12.5px; opacity:.88; }\nh2 { font-size:13.5px; font-weight:700; border-bottom:2px solid #eef0f7;\n     padding-bottom:6px; margin:24px 0 11px; color:#0f172a; }\np  { font-size:12.5px; color:#475569; line-height:1.75; margin-bottom:11px; }\ntable { width:100%; border-collapse:collapse; margin:5px 0 16px; font-size:12px; }\nth { background:#f8f9fc; padding:8px 12px; text-align:left; font-size:9.5px;\n     text-transform:uppercase; letter-spacing:.06em; color:#64748b;\n     border-bottom:1px solid #e2e8f0; font-weight:700; }\ntd { padding:8px 12px; border-bottom:1px solid #f1f5f9; }\ntr:last-child td { border-bottom:none; }\n.kpis { display:grid; grid-template-columns:repeat(4,1fr); gap:11px; margin:10px 0 20px; }\n.kpi  { background:#f8f9fc; border-radius:9px; padding:13px;\n        border:1px solid #e2e8f0; text-align:center; }\n.kpi .v { font-size:20px; font-weight:700; line-height:1.2; }\n.kpi .l { font-size:9.5px; color:#64748b; margin-top:3px;\n          text-transform:uppercase; letter-spacing:.05em; }\n.gr { color:#059669; } .rd { color:#dc2626; } .am { color:#d97706; }\n.bl { color:#2563eb; } .pu { color:#7c3aed; } .cy { color:#0891b2; }\n.bge { background:#ecfdf5; color:#059669; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bgr { background:#fef2f2; color:#dc2626; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bga { background:#fffbeb; color:#d97706; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bls { border-left:3px solid; padding:10px 14px; border-radius:0 7px 7px 0; margin-bottom:8px; }\n.bls.hi { border-color:#dc2626; background:#fef2f2; }\n.bls.me { border-color:#d97706; background:#fffbeb; }\n.bls .t { font-size:12.5px; font-weight:700; margin-bottom:3px; }\n.bls .d { font-size:11.5px; color:#64748b; }\n.ft { margin-top:32px; padding-top:14px; border-top:1px solid #e2e8f0;\n      font-size:10.5px; color:#94a3b8; display:flex; justify-content:space-between; }\n.tip { background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px;\n       padding:10px 14px; margin-bottom:20px; font-size:11.5px; color:#1d4ed8;\n       display:flex; align-items:center; gap:8px; }\n@media print {\n  .page { box-shadow:none; padding:20px; }\n  body  { background:#fff; }\n  .tip  { display:none; }\n}\n</style><script>setTimeout(()=>{window.focus();window.print();},600);</script></head><body><div class=\"page\"><div class=\"tip\">&#128438; <strong>Save as PDF:</strong> This report has opened your browser's print dialog. Choose <strong>Save as PDF</strong> as the destination.</div><div class=\"hdr\" style=\"background:linear-gradient(135deg,#2563EB,#0891B2)\"><h1>Lender Analysis Pack</h1><div class=\"sub\">James Broker &nbsp;&bull;&nbsp; AFG Aggregator &nbsp;&bull;&nbsp; May 2025</div></div><h2>Portfolio Overview</h2><p>Your trail book spans <strong>7 lenders</strong>, total gross trail <strong>$47,230</strong> across <strong>284 accounts</strong>. CBA is the dominant lender at 27.2% concentration. Macquarie is the fastest growing (+12.4% MoM).</p><h2>Full Lender Breakdown &mdash; May 2025</h2><table><tr><th>Lender</th><th>Trail</th><th>Loans</th><th>Share</th><th>Avg/Loan</th><th>MoM</th><th>Status</th></tr><tr><td><strong>CBA</strong></td><td>$12,840</td><td>68</td><td>27.2%</td><td>$189</td><td class=\"gr\">+5.2%</td><td><span class=\"bga\">Concentration</span></td></tr><tr><td><strong>ANZ</strong></td><td>$9,210</td><td>51</td><td>19.5%</td><td>$181</td><td class=\"rd\">-8.3%</td><td><span class=\"bgr\">Missing Loans</span></td></tr><tr><td><strong>Westpac</strong></td><td>$7,650</td><td>43</td><td>16.2%</td><td>$178</td><td class=\"rd\">-18.1%</td><td><span class=\"bga\">Declining</span></td></tr><tr><td><strong>NAB</strong></td><td>$6,420</td><td>38</td><td>13.6%</td><td>$169</td><td class=\"gr\">+2.9%</td><td><span class=\"bge\">Stable</span></td></tr><tr><td><strong>Macquarie</strong></td><td>$4,870</td><td>27</td><td>10.3%</td><td>$180</td><td class=\"gr\">+12.4%</td><td><span class=\"bge\">Growing</span></td></tr><tr><td><strong>ING</strong></td><td>$3,240</td><td>19</td><td>6.9%</td><td>$171</td><td class=\"am\">Clawback</td><td><span class=\"bga\">Clawback</span></td></tr><tr><td><strong>Others</strong></td><td>$3,000</td><td>38</td><td>6.3%</td><td>$79</td><td style=\"color:#64748b\">Stable</td><td>Monitor</td></tr><tr style=\"background:#f8f9fc;font-weight:700\"><td>TOTAL</td><td>$47,230</td><td>284</td><td>100%</td><td>$166</td><td class=\"gr\">+3.1%</td><td></td></tr></table><h2>Concentration Risk Analysis</h2><table><tr><th>Rule</th><th>Status</th><th>Action Required</th></tr><tr><td>Single lender &lt; 25%</td><td><span class=\"bgr\">CBA at 27.2% &mdash; FAIL</span></td><td>Direct next 2&ndash;3 settlements to ANZ or Macquarie</td></tr><tr><td>Top 3 lenders &lt; 60%</td><td><span class=\"bga\">62.9% &mdash; Borderline</span></td><td>Monitor closely</td></tr><tr><td>Active lenders &ge; 5</td><td><span class=\"bge\">7 active lenders &mdash; PASS</span></td><td>No action required</td></tr></table><h2>Growth Leaders &amp; Concerns</h2><table><tr><th>Lender</th><th>Trend</th><th>12-Month Change</th><th>Commentary</th></tr><tr><td>Macquarie</td><td><span class=\"bge\">&#8593; Growing</span></td><td class=\"gr\">+28.2% YTD</td><td>Strongest growth. Continue allocating settlements here.</td></tr><tr><td>CBA</td><td><span class=\"bge\">&#8593; Growing</span></td><td class=\"gr\">+11.4% YTD</td><td>Strong but monitor concentration. Avoid over-reliance.</td></tr><tr><td>ANZ</td><td><span class=\"bgr\">&#8595; Declining</span></td><td class=\"rd\">-4.2% YTD</td><td>Missing accounts flagged. Investigate with BDM urgently.</td></tr><tr><td>Westpac</td><td><span class=\"bgr\">&#8595; Declining</span></td><td class=\"rd\">-9.7% YTD</td><td>Consistent decline &mdash; likely client refinancing activity.</td></tr></table><div class=\"ft\"><span>Generated by TrailIQ \u2014 May 2025</span><span>Confidential \u2014 For broker use only</span></div></div></body></html>";
const RPT_MISSING  = "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\"><title>TrailIQ \u2014 Missing Trail Report</title><style>\n* { box-sizing:border-box; margin:0; padding:0; }\nbody { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;\n       background:#f0f2f8; color:#0f172a; }\n.page { max-width:900px; margin:0 auto; padding:40px;\n        background:#fff; min-height:100vh; box-shadow:0 0 40px rgba(0,0,0,.07); }\n.hdr  { color:#fff; padding:24px 28px; border-radius:12px; margin-bottom:28px; }\n.hdr h1 { font-size:20px; font-weight:700; margin-bottom:5px; }\n.hdr .sub { font-size:12.5px; opacity:.88; }\nh2 { font-size:13.5px; font-weight:700; border-bottom:2px solid #eef0f7;\n     padding-bottom:6px; margin:24px 0 11px; color:#0f172a; }\np  { font-size:12.5px; color:#475569; line-height:1.75; margin-bottom:11px; }\ntable { width:100%; border-collapse:collapse; margin:5px 0 16px; font-size:12px; }\nth { background:#f8f9fc; padding:8px 12px; text-align:left; font-size:9.5px;\n     text-transform:uppercase; letter-spacing:.06em; color:#64748b;\n     border-bottom:1px solid #e2e8f0; font-weight:700; }\ntd { padding:8px 12px; border-bottom:1px solid #f1f5f9; }\ntr:last-child td { border-bottom:none; }\n.kpis { display:grid; grid-template-columns:repeat(4,1fr); gap:11px; margin:10px 0 20px; }\n.kpi  { background:#f8f9fc; border-radius:9px; padding:13px;\n        border:1px solid #e2e8f0; text-align:center; }\n.kpi .v { font-size:20px; font-weight:700; line-height:1.2; }\n.kpi .l { font-size:9.5px; color:#64748b; margin-top:3px;\n          text-transform:uppercase; letter-spacing:.05em; }\n.gr { color:#059669; } .rd { color:#dc2626; } .am { color:#d97706; }\n.bl { color:#2563eb; } .pu { color:#7c3aed; } .cy { color:#0891b2; }\n.bge { background:#ecfdf5; color:#059669; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bgr { background:#fef2f2; color:#dc2626; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bga { background:#fffbeb; color:#d97706; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bls { border-left:3px solid; padding:10px 14px; border-radius:0 7px 7px 0; margin-bottom:8px; }\n.bls.hi { border-color:#dc2626; background:#fef2f2; }\n.bls.me { border-color:#d97706; background:#fffbeb; }\n.bls .t { font-size:12.5px; font-weight:700; margin-bottom:3px; }\n.bls .d { font-size:11.5px; color:#64748b; }\n.ft { margin-top:32px; padding-top:14px; border-top:1px solid #e2e8f0;\n      font-size:10.5px; color:#94a3b8; display:flex; justify-content:space-between; }\n.tip { background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px;\n       padding:10px 14px; margin-bottom:20px; font-size:11.5px; color:#1d4ed8;\n       display:flex; align-items:center; gap:8px; }\n@media print {\n  .page { box-shadow:none; padding:20px; }\n  body  { background:#fff; }\n  .tip  { display:none; }\n}\n</style><script>setTimeout(()=>{window.focus();window.print();},600);</script></head><body><div class=\"page\"><div class=\"tip\">&#128438; <strong>Save as PDF:</strong> This report has opened your browser's print dialog. Choose <strong>Save as PDF</strong> as the destination.</div><div class=\"hdr\" style=\"background:linear-gradient(135deg,#dc2626,#991b1b)\"><h1>Missing Trail Detection Report</h1><div class=\"sub\">James Broker &nbsp;&bull;&nbsp; AFG Aggregator &nbsp;&bull;&nbsp; May 2025</div></div><h2>Detection Summary</h2><p>This report identifies all commission anomalies in the May 2025 AFG statement versus April 2025 and the 3-month rolling average. Total estimated monthly revenue impact: <strong style=\"color:#dc2626\">-$4,170</strong>. Three issues require action within 48 hours.</p><div class=\"kpis\"><div class=\"kpi\"><div class=\"v rd\">-$4,170</div><div class=\"l\">Revenue Impact</div></div><div class=\"kpi\"><div class=\"v rd\">3</div><div class=\"l\">Missing Accounts</div></div><div class=\"kpi\"><div class=\"v am\">1</div><div class=\"l\">Clawback</div></div><div class=\"kpi\"><div class=\"v am\">2</div><div class=\"l\">Reduced Accounts</div></div></div><h2>Missing Loan Accounts &mdash; ANZ (3 Accounts)</h2><p>The following accounts were present in April 2025 but are completely absent from May 2025. Contact your ANZ BDM with these account numbers immediately.</p><table><tr><th>Account</th><th>Client</th><th>Last Trail</th><th>Last Seen</th><th>Annual Loss</th><th>Action</th></tr><tr><td>A-3312</td><td>O'Brien &amp; Partners</td><td>$215/mo</td><td>Apr 2025</td><td class=\"rd\"><strong>$2,580/yr</strong></td><td>Contact ANZ BDM urgently</td></tr><tr><td>A-7741</td><td>Unknown &mdash; cross-ref</td><td>$210/mo</td><td>Apr 2025</td><td class=\"rd\"><strong>$2,520/yr</strong></td><td>Cross-ref loan register</td></tr><tr><td>A-5509</td><td>Unknown &mdash; cross-ref</td><td>$195/mo</td><td>Apr 2025</td><td class=\"rd\"><strong>$2,340/yr</strong></td><td>Cross-ref loan register</td></tr><tr style=\"background:#fef2f2;font-weight:700\"><td colspan=\"4\">TOTAL MISSING TRAIL</td><td class=\"rd\">$7,440/yr</td><td><span class=\"bgr\">Priority: Immediate</span></td></tr></table><h2>Clawback Detected &mdash; ING</h2><div class=\"bls hi\"><div class=\"t\">Clawback: -$950.00 &mdash; Account A-3312 &mdash; ING</div><div class=\"d\">An upfront commission clawback of $950 was deducted this month. This occurs when a loan is discharged within the clawback period (typically 12&ndash;18 months). Verify the discharge date and confirm accuracy with ING Broker Support.</div></div><h2>Reduced Trail Accounts</h2><table><tr><th>Account</th><th>Client</th><th>Lender</th><th>Apr Trail</th><th>May Trail</th><th>Change</th><th>Likely Cause</th></tr><tr><td>A-3847</td><td>David &amp; Emma Patel</td><td>Westpac</td><td>$382</td><td>$340</td><td class=\"rd\">-$42</td><td>Partial repayment / rate change</td></tr><tr><td>A-7723</td><td>Kumar &amp; Associates</td><td>Westpac</td><td>$350</td><td>$295</td><td class=\"rd\">-$55</td><td>Loan balance reduction</td></tr></table><h2>Priority Action List</h2><table><tr><th>Priority</th><th>Action</th><th>Contact</th><th>Deadline</th></tr><tr><td><span class=\"bgr\">1 &mdash; Urgent</span></td><td>Call ANZ BDM &mdash; report accounts A-3312, A-7741, A-5509</td><td>ANZ Business Banking</td><td>Within 48 hrs</td></tr><tr><td><span class=\"bgr\">2 &mdash; Urgent</span></td><td>Verify ING clawback &mdash; request discharge date</td><td>ING Broker Support</td><td>Within 48 hrs</td></tr><tr><td><span class=\"bga\">3 &mdash; Medium</span></td><td>Review Westpac accounts A-3847 &amp; A-7723</td><td>Westpac BDM</td><td>Within 1 week</td></tr></table><div class=\"ft\"><span>Generated by TrailIQ \u2014 May 2025</span><span>Confidential \u2014 For broker use only</span></div></div></body></html>";
const RPT_YTD      = "<!DOCTYPE html><html lang=\"en\"><head><meta charset=\"utf-8\"><title>TrailIQ \u2014 YTD Performance Pack</title><style>\n* { box-sizing:border-box; margin:0; padding:0; }\nbody { font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif;\n       background:#f0f2f8; color:#0f172a; }\n.page { max-width:900px; margin:0 auto; padding:40px;\n        background:#fff; min-height:100vh; box-shadow:0 0 40px rgba(0,0,0,.07); }\n.hdr  { color:#fff; padding:24px 28px; border-radius:12px; margin-bottom:28px; }\n.hdr h1 { font-size:20px; font-weight:700; margin-bottom:5px; }\n.hdr .sub { font-size:12.5px; opacity:.88; }\nh2 { font-size:13.5px; font-weight:700; border-bottom:2px solid #eef0f7;\n     padding-bottom:6px; margin:24px 0 11px; color:#0f172a; }\np  { font-size:12.5px; color:#475569; line-height:1.75; margin-bottom:11px; }\ntable { width:100%; border-collapse:collapse; margin:5px 0 16px; font-size:12px; }\nth { background:#f8f9fc; padding:8px 12px; text-align:left; font-size:9.5px;\n     text-transform:uppercase; letter-spacing:.06em; color:#64748b;\n     border-bottom:1px solid #e2e8f0; font-weight:700; }\ntd { padding:8px 12px; border-bottom:1px solid #f1f5f9; }\ntr:last-child td { border-bottom:none; }\n.kpis { display:grid; grid-template-columns:repeat(4,1fr); gap:11px; margin:10px 0 20px; }\n.kpi  { background:#f8f9fc; border-radius:9px; padding:13px;\n        border:1px solid #e2e8f0; text-align:center; }\n.kpi .v { font-size:20px; font-weight:700; line-height:1.2; }\n.kpi .l { font-size:9.5px; color:#64748b; margin-top:3px;\n          text-transform:uppercase; letter-spacing:.05em; }\n.gr { color:#059669; } .rd { color:#dc2626; } .am { color:#d97706; }\n.bl { color:#2563eb; } .pu { color:#7c3aed; } .cy { color:#0891b2; }\n.bge { background:#ecfdf5; color:#059669; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bgr { background:#fef2f2; color:#dc2626; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bga { background:#fffbeb; color:#d97706; padding:2px 7px; border-radius:20px;\n       font-size:11px; font-weight:600; }\n.bls { border-left:3px solid; padding:10px 14px; border-radius:0 7px 7px 0; margin-bottom:8px; }\n.bls.hi { border-color:#dc2626; background:#fef2f2; }\n.bls.me { border-color:#d97706; background:#fffbeb; }\n.bls .t { font-size:12.5px; font-weight:700; margin-bottom:3px; }\n.bls .d { font-size:11.5px; color:#64748b; }\n.ft { margin-top:32px; padding-top:14px; border-top:1px solid #e2e8f0;\n      font-size:10.5px; color:#94a3b8; display:flex; justify-content:space-between; }\n.tip { background:#eff6ff; border:1px solid #bfdbfe; border-radius:8px;\n       padding:10px 14px; margin-bottom:20px; font-size:11.5px; color:#1d4ed8;\n       display:flex; align-items:center; gap:8px; }\n@media print {\n  .page { box-shadow:none; padding:20px; }\n  body  { background:#fff; }\n  .tip  { display:none; }\n}\n</style><script>setTimeout(()=>{window.focus();window.print();},600);</script></head><body><div class=\"page\"><div class=\"tip\">&#128438; <strong>Save as PDF:</strong> This report has opened your browser's print dialog. Choose <strong>Save as PDF</strong> as the destination.</div><div class=\"hdr\" style=\"background:linear-gradient(135deg,#7c3aed,#2563eb)\"><h1>Year-to-Date Performance Pack</h1><div class=\"sub\">James Broker &nbsp;&bull;&nbsp; AFG Aggregator &nbsp;&bull;&nbsp; Jun 2024 &ndash; May 2025</div></div><h2>YTD Summary</h2><p>Total trail income over 12 months: <strong>$531,870</strong>. Monthly average: <strong>$44,322</strong>. Growth from $41,200 (Jun 2024) to $47,230 (May 2025): <strong class=\"gr\">+14.6%</strong>.</p><div class=\"kpis\"><div class=\"kpi\"><div class=\"v pu\">$531,870</div><div class=\"l\">Total Trail (12mo)</div></div><div class=\"kpi\"><div class=\"v bl\">$44,322</div><div class=\"l\">Monthly Average</div></div><div class=\"kpi\"><div class=\"v gr\">+14.6%</div><div class=\"l\">YTD Growth</div></div><div class=\"kpi\"><div class=\"v cy\">$47,230</div><div class=\"l\">Latest Month</div></div></div><h2>Monthly Trail History</h2><table><tr><th>Month</th><th>Gross Trail</th><th>Net Trail</th><th>Active Loans</th><th>MoM Change</th></tr><tr><td>Jun 2024</td><td>$41,200</td><td>$40,000</td><td>271</td><td style=\"color:#94a3b8\">Baseline</td></tr><tr><td>Jul 2024</td><td>$42,800</td><td>$42,000</td><td>274</td><td class=\"gr\">+3.9%</td></tr><tr><td>Aug 2024</td><td>$43,100</td><td>$41,600</td><td>276</td><td class=\"gr\">+0.7%</td></tr><tr><td>Sep 2024</td><td>$44,200</td><td>$43,600</td><td>279</td><td class=\"gr\">+2.6%</td></tr><tr><td>Oct 2024</td><td>$43,800</td><td>$41,700</td><td>278</td><td class=\"rd\">-0.9%</td></tr><tr><td>Nov 2024</td><td>$44,900</td><td>$44,000</td><td>281</td><td class=\"gr\">+2.5%</td></tr><tr><td>Dec 2024</td><td>$43,200</td><td>$42,500</td><td>279</td><td class=\"rd\">-3.8%</td></tr><tr><td>Jan 2025</td><td>$44,600</td><td>$43,500</td><td>282</td><td class=\"gr\">+3.2%</td></tr><tr><td>Feb 2025</td><td>$45,100</td><td>$44,300</td><td>283</td><td class=\"gr\">+1.1%</td></tr><tr><td>Mar 2025</td><td>$46,200</td><td>$44,800</td><td>286</td><td class=\"gr\">+2.4%</td></tr><tr><td>Apr 2025</td><td>$45,800</td><td>$45,200</td><td>284</td><td class=\"rd\">-0.9%</td></tr><tr style=\"background:#f0fdf4\"><td><strong>May 2025</strong></td><td><strong>$47,230</strong></td><td><strong>$46,280</strong></td><td><strong>284</strong></td><td class=\"gr\"><strong>+3.1%</strong></td></tr><tr style=\"background:#f8f9fc;font-weight:700\"><td>TOTAL / AVG</td><td>$531,870 total</td><td>$519,520 total</td><td>280 avg</td><td class=\"gr\">+14.6% YTD</td></tr></table><h2>Milestone Tracker</h2><table><tr><th>Milestone</th><th>Target</th><th>Status</th><th>Date</th></tr><tr><td>$45,000/month trail</td><td>$45,000</td><td><span class=\"bge\">&#10003; Achieved</span></td><td>Feb 2025</td></tr><tr><td>$50,000/month trail</td><td>$50,000</td><td><span class=\"bga\">In Progress</span></td><td>Est. Aug&ndash;Sep 2025</td></tr><tr><td>300 active accounts</td><td>300 loans</td><td><span class=\"bga\">In Progress (284)</span></td><td>Est. Q3 2025</td></tr><tr><td>$600K annual run-rate</td><td>$600,000/yr</td><td><span class=\"bga\">In Progress</span></td><td>Est. Q4 2025</td></tr></table><h2>Growth Projection</h2><p>At the current compound growth rate of 14.6% per year, trail income is projected to reach approximately <strong>$54,100/month</strong> by May 2026, an annual run-rate of <strong>~$649,000</strong>. Protecting existing accounts from clawbacks and refinancing is the highest-impact lever available.</p><div class=\"ft\"><span>Generated by TrailIQ \u2014 May 2025</span><span>Confidential \u2014 For broker use only</span></div></div></body></html>";
const RPT_CSV = () => {
  const hdr  = ["Account ID","Client","Lender","Loan Balance","Trail/mo","MoM Change ($)","Status"];
  const rows = LOANS.map(l => [l.id, '"'+l.client+'"', l.lender, l.balance, l.trail, l.change, l.status].join(","));
  return [hdr.join(","), ...rows].join("\n");
};

const GENERATORS = {
  "Monthly Trail Report":    () => dlFile("TrailIQ_Monthly_Trail_Report_May2025.html",    RPT_MONTHLY),
  "Portfolio Health Report": () => dlFile("TrailIQ_Portfolio_Health_Report_May2025.html", RPT_HEALTH),
  "Lender Analysis Pack":    () => dlFile("TrailIQ_Lender_Analysis_Pack_May2025.html",    RPT_LENDERS),
  "Missing Trail Report":    () => dlFile("TrailIQ_Missing_Trail_Report_May2025.html",    RPT_MISSING),
  "YTD Performance Pack":    () => dlFile("TrailIQ_YTD_Performance_Pack_May2025.html",    RPT_YTD),
  "Data Export":             () => dlFile("TrailIQ_Loan_Accounts_May2025.csv",            RPT_CSV(), "text/csv;charset=utf-8"),
};


const ReportsView = ({ autoSend, setAutoSend, onToast }) => {
  const [repPeriod, setRepPeriod] = useState("all");
  const [generating, setGenerating] = useState(null);
  const [done, setDone] = useState(new Set());

  const PERIODS = [
    { id:"all",      label:"All Periods (Feb–Aug 2025)" },
    { id:"Feb 2025", label:"Feb 2025" }, { id:"Mar 2025", label:"Mar 2025" },
    { id:"Apr 2025", label:"Apr 2025" }, { id:"May 2025", label:"May 2025" },
    { id:"Jun 2025", label:"Jun 2025" }, { id:"Jul 2025", label:"Jul 2025" },
    { id:"Aug 2025", label:"Aug 2025" },
  ];

  const filteredLoans = repPeriod === "all" ? LOANS : LOANS.filter(l => l.month === repPeriod);

  const toCSV = (rows, headers) => {
    const blob = new Blob([[headers.join(","), ...rows].join("\n")], { type:"text/csv" });
    return URL.createObjectURL(blob);
  };

  const download = (url, name) => {
    const a = Object.assign(document.createElement("a"), { href:url, download:name });
    document.body.appendChild(a); a.click(); document.body.removeChild(a);
  };

  const REPORTS = [
    {
      id:"trail_summary", icon:"📊", title:"Trail Income Summary",
      desc:"Monthly totals, lender breakdown, MoM change. Clean one-page overview.",
      color: T.teal,
      generate() {
        const periods = ["Feb 2025","Mar 2025","Apr 2025","May 2025","Jun 2025","Jul 2025","Aug 2025"];
        const perPeriod = repPeriod === "all" ? periods : [repPeriod];
        const hdrs = ["Period","Total Loans","Gross Trail (inc GST)","Avg Trail/Loan","Top Lender","Top Lender %"];
        const rows = perPeriod.map(p => {
          const loans = LOANS.filter(l => l.month === p);
          const total = loans.reduce((s,l) => s+l.trail, 0).toFixed(2);
          const avg   = loans.length ? (loans.reduce((s,l)=>s+l.trail,0)/loans.length).toFixed(2) : "0";
          const lmap  = {}; loans.forEach(l => { lmap[l.lender] = (lmap[l.lender]||0)+l.trail; });
          const top   = Object.entries(lmap).sort((a,b)=>b[1]-a[1])[0];
          const topPct= top && +total > 0 ? (top[1]/+total*100).toFixed(1)+"%" : "—";
          return [p, loans.length, `$${total}`, `$${avg}`, top?.[0]||"—", topPct].join(",");
        });
        download(toCSV(rows, hdrs), `TrailIQ_Summary_${repPeriod}.csv`);
      },
    },
    {
      id:"loan_detail", icon:"📋", title:"Full Loan Detail",
      desc:"Every loan account with RCTI period, balance, trail, settlement & invoice dates.",
      color: T.blue,
      generate() {
        const hdrs = ["Period","RCTI Start","RCTI End","Account ID","Client","Lender","Balance","Trail (inc GST)","Settlement Date","Invoice Date","Status"];
        const rows = filteredLoans.map(l =>
          [l.month,l.rctiStart,l.rctiEnd,l.id,`"${l.client}"`,l.lender,l.balance,l.trail,l.settleDate||"",l.invoiceDate||"",l.status].join(",")
        );
        download(toCSV(rows, hdrs), `TrailIQ_LoanDetail_${repPeriod}.csv`);
      },
    },
    {
      id:"zero_trail", icon:"🚨", title:"Zero Trail Alert Report",
      desc:"All accounts with $0 trail income — potential lost revenue requiring immediate investigation.",
      color: T.red,
      generate() {
        const zeros = filteredLoans.filter(l => l.trail === 0);
        const hdrs  = ["Period","Account ID","Client","Lender","Balance","Last Trail","RCTI Start","Settlement Date"];
        const rows  = zeros.map(l => {
          const lastT = LOANS.filter(x => x.id===l.id && x.trail>0).sort((a,b)=>b.month.localeCompare(a.month))[0];
          return [l.month,l.id,`"${l.client}"`,l.lender,l.balance,lastT?`$${lastT.trail}`:"Never",l.rctiStart,l.settleDate||""].join(",");
        });
        download(toCSV(rows.length ? rows : [["No zero-trail accounts found"]], hdrs), `TrailIQ_ZeroTrail_${repPeriod}.csv`);
      },
    },
    {
      id:"lender_perf", icon:"🏦", title:"Lender Performance Report",
      desc:"Trail income, loan count, average per loan and MoM trend — by lender.",
      color: T.purple,
      generate() {
        const lmap = {};
        filteredLoans.forEach(l => {
          if (!lmap[l.lender]) lmap[l.lender] = { trail:0, count:0 };
          lmap[l.lender].trail += l.trail; lmap[l.lender].count++;
        });
        const total = Object.values(lmap).reduce((s,v)=>s+v.trail,0);
        const hdrs  = ["Lender","Total Trail","Loan Count","Avg Trail/Loan","% of Book"];
        const rows  = Object.entries(lmap).sort((a,b)=>b[1].trail-a[1].trail)
          .map(([name,v]) => [name, `$${v.trail.toFixed(2)}`, v.count, `$${(v.trail/v.count).toFixed(2)}`, `${(v.trail/total*100).toFixed(1)}%`].join(","));
        download(toCSV(rows, hdrs), `TrailIQ_LenderPerf_${repPeriod}.csv`);
      },
    },
    {
      id:"retention", icon:"🎯", title:"Client Retention Report",
      desc:"At-risk clients: zero trail, low balance, churned, and rate-review candidates.",
      color: T.gold,
      generate() {
        const latest = LOANS.filter(l => l.month==="Aug 2025");
        const prev   = LOANS.filter(l => l.month==="Jul 2025");
        const latIds = new Set(latest.map(l=>l.id));
        const hdrs   = ["Risk Level","Account ID","Client","Lender","Balance","Trail/mo","Reason","Recommended Action","Settlement Date"];
        const rows   = [];
        latest.filter(l=>l.trail===0&&l.balance>0).forEach(l =>
          rows.push(["ZERO TRAIL",l.id,`"${l.client}"`,l.lender,l.balance,0,"No trail income this period","Call lender — may be discharged",l.settleDate||""].join(","))
        );
        prev.filter(l=>!latIds.has(l.id)).forEach(l =>
          rows.push(["CHURNED",l.id,`"${l.client}"`,l.lender,l.balance,l.trail,"Missing from Aug 2025","Contact client — may have refinanced elsewhere",l.settleDate||""].join(","))
        );
        latest.filter(l=>l.trail>0&&l.balance>0&&l.balance<150000).forEach(l =>
          rows.push(["LOW BALANCE",l.id,`"${l.client}"`,l.lender,l.balance,l.trail,`Balance $${l.balance.toLocaleString()} — close to payoff`,"Proactive refinance conversation",l.settleDate||""].join(","))
        );
        download(toCSV(rows.length ? rows : [["No at-risk clients found"]], hdrs), `TrailIQ_Retention_Aug2025.csv`);
      },
    },
  ];

  const handleGenerate = (rep) => {
    if (generating) return;
    setGenerating(rep.id);
    setTimeout(() => {
      rep.generate();
      setDone(prev => new Set([...prev, rep.id]));
      setGenerating(null);
      onToast?.({ msg:`✓ ${rep.title} downloaded`, ok:true });
    }, 600);
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:20 }}>

      {/* ── Period selector ─────────────────────────────────────────────────── */}
      <div style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:14, padding:"18px 20px" }}>
        <div style={{ fontSize:14, fontWeight:700, color:T.text, marginBottom:4, fontFamily:"Sora,sans-serif" }}>Report Period</div>
        <div style={{ fontSize:12, color:T.muted, marginBottom:14 }}>Choose which RCTI period to include in the downloaded reports</div>
        <div style={{ display:"flex", flexWrap:"wrap", gap:8 }}>
          {PERIODS.map(p => (
            <button key={p.id} onClick={() => { setRepPeriod(p.id); setDone(new Set()); }}
              style={{ padding:"7px 14px", borderRadius:20, fontSize:12, fontFamily:"inherit", cursor:"pointer",
                border:`1.5px solid ${repPeriod===p.id ? T.teal : T.border}`,
                background: repPeriod===p.id ? `${T.teal}14` : T.bg,
                color: repPeriod===p.id ? T.teal : T.muted,
                fontWeight: repPeriod===p.id ? 700 : 400 }}>
              {p.label}
            </button>
          ))}
        </div>
        <div style={{ marginTop:12, fontSize:11, color:T.muted }}>
          Selected: <strong style={{ color:T.text }}>{PERIODS.find(p=>p.id===repPeriod)?.label}</strong>
          {" · "}<strong style={{ color:T.text }}>{filteredLoans.length}</strong> loan records
          {" · "}Total trail: <strong style={{ color:T.teal }}>${filteredLoans.reduce((s,l)=>s+l.trail,0).toFixed(2)}</strong>
        </div>
      </div>

      {/* ── Report cards ─────────────────────────────────────────────────────── */}
      <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:14 }}>
        {REPORTS.map(rep => {
          const isDone = done.has(rep.id);
          const isGen  = generating === rep.id;
          return (
            <div key={rep.id} style={{ background:T.surface, border:`1px solid ${isDone ? rep.color+"60" : T.border}`,
              borderRadius:14, padding:"18px 20px", display:"flex", flexDirection:"column", gap:10,
              transition:"border-color 0.2s" }}>
              <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start" }}>
                <div>
                  <div style={{ fontSize:24, marginBottom:6 }}>{rep.icon}</div>
                  <div style={{ fontSize:14, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>{rep.title}</div>
                  <div style={{ fontSize:11, color:T.muted, marginTop:4, lineHeight:1.55 }}>{rep.desc}</div>
                </div>
              </div>
              <button onClick={() => handleGenerate(rep)} disabled={!!generating}
                style={{ marginTop:"auto", padding:"9px 16px", borderRadius:8, border:"none", fontSize:12, fontWeight:700,
                  fontFamily:"inherit", cursor: generating ? "default" : "pointer",
                  background: isDone ? rep.color : isGen ? `${rep.color}60` : rep.color,
                  color:"#fff", display:"flex", alignItems:"center", justifyContent:"center", gap:7,
                  opacity: generating && !isGen ? 0.5 : 1, transition:"all 0.2s" }}>
                {isGen ? <><span style={{ width:12, height:12, border:"2px solid #fff", borderTopColor:"transparent", borderRadius:"50%", display:"inline-block", animation:"spin 0.7s linear infinite" }}/> Generating…</>
                 : isDone ? "✓ Downloaded — Download Again"
                 : <><Download size={13}/> Download CSV</>}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};


const PLANS = [
  {
    name:"Starter", price:"$29", tag:null,
    desc:"For brokers tracking their first trail book",
    color:T.blue,
    features:["Up to 3 statement uploads/month","Basic trail trend charts","Email alerts","30-day history","1 PDF report/month"],
    cta:"Select Starter", current:false,
  },
  {
    name:"Pro", price:"$79", tag:"Your Current Plan",
    desc:"Everything you need to protect and grow your trail income",
    color:T.teal,
    features:["Unlimited statement uploads","Full 12-month analysis","Day-normalised comparison ⚖️","Month comparison tool","AI portfolio insights","Missing trail detection","All PDF & CSV reports","Priority email support"],
    cta:"Current Plan", current:true,
  },
  {
    name:"Enterprise", price:"$149", tag:"Most Popular",
    desc:"For high-volume brokers and broker groups",
    color:T.purple,
    features:["Everything in Pro","Industry benchmarking (anonymous)","AI trail forecasting","CRM integration (Salesforce, HubSpot)","Xero integration","Team access — up to 5 users","Portfolio valuation calculator","Dedicated account manager"],
    cta:"Upgrade to Enterprise", current:false,
  },
];

const UpgradeModal = ({ onClose, onToast }) => {
  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  return (
    <div style={{ position:"absolute", inset:0, background:"rgba(15,23,42,0.52)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center" }}
         onClick={onClose}>
      <div style={{ background:"#fff", borderRadius:16, width:760, maxWidth:"calc(100% - 32px)", padding:"30px 32px", boxShadow:"0 24px 60px rgba(0,0,0,0.18)", maxHeight:"calc(100vh - 48px)", overflowY:"auto" }}
           onClick={e => e.stopPropagation()}>

        {/* Header */}
        <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", marginBottom:26 }}>
          <div>
            <div style={{ fontSize:20, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>Choose Your Plan</div>
            <div style={{ fontSize:12, color:T.muted, marginTop:4 }}>Billed monthly · Cancel anytime · All plans include a 14-day free trial</div>
          </div>
          <button onClick={onClose} style={{ background:"transparent", border:"none", color:T.muted, cursor:"pointer", padding:4, display:"flex", borderRadius:6 }}><X size={18}/></button>
        </div>

        {/* Plans */}
        <div style={{ display:"grid", gridTemplateColumns:"repeat(3,1fr)", gap:16 }}>
          {PLANS.map((plan, i) => (
            <div key={i} style={{ border:`${plan.current?"2":"1"}px solid ${plan.current?plan.color:T.border}`, borderRadius:13, padding:"22px", position:"relative", background:plan.current?`${plan.color}05`:"#fff", transition:"box-shadow 0.15s" }}
                 onMouseEnter={e => { if(!plan.current) e.currentTarget.style.boxShadow="0 4px 16px rgba(0,0,0,0.09)"; }}
                 onMouseLeave={e => { e.currentTarget.style.boxShadow="none"; }}>
              {plan.tag && (
                <div style={{ position:"absolute", top:-11, left:"50%", transform:"translateX(-50%)", background:plan.color, color:"#fff", fontSize:10, fontWeight:700, padding:"3px 12px", borderRadius:20, whiteSpace:"nowrap" }}>
                  {plan.tag}
                </div>
              )}

              <div style={{ fontSize:13, fontWeight:700, color:plan.color, marginBottom:6 }}>{plan.name}</div>
              <div style={{ display:"flex", alignItems:"flex-end", gap:3, marginBottom:5 }}>
                <span style={{ fontSize:30, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif", lineHeight:1 }}>{plan.price}</span>
                <span style={{ fontSize:12, color:T.muted, paddingBottom:4 }}>/month</span>
              </div>
              <div style={{ fontSize:11, color:T.muted, marginBottom:16, lineHeight:"1.55" }}>{plan.desc}</div>

              <div style={{ display:"flex", flexDirection:"column", gap:7, marginBottom:20 }}>
                {plan.features.map((f, fi) => (
                  <div key={fi} style={{ display:"flex", alignItems:"flex-start", gap:7, fontSize:11, color:T.muted }}>
                    <CheckCircle size={12} color={plan.color} style={{ flexShrink:0, marginTop:1 }}/>
                    <span>{f}</span>
                  </div>
                ))}
              </div>

              <button
                onClick={() => { if (!plan.current) { onToast(`Redirecting to ${plan.name} checkout…`); onClose(); } }}
                style={{ width:"100%", background:plan.current?`${plan.color}15`:plan.color, color:plan.current?plan.color:"#fff", border:`1px solid ${plan.color}40`, borderRadius:8, padding:"9px", fontSize:12, fontWeight:600, cursor:plan.current?"default":"pointer", fontFamily:"inherit", transition:"opacity 0.15s" }}>
                {plan.cta}
              </button>
            </div>
          ))}
        </div>

        <div style={{ marginTop:20, textAlign:"center", fontSize:11, color:T.muted }}>
          🔒 Secure billing via Stripe · GST included · Australian-based support
        </div>
      </div>
    </div>
  );
};

// ─────────────────────────────────────────────
// SETTINGS MODAL
// ─────────────────────────────────────────────
const SettingsModal = ({ onClose, onToast }) => {
  const [tab, setTab]   = useState("profile");
  const [saved, setSaved] = useState(false);

  // Profile state
  const [name,       setName]       = useState("James Broker");
  const [email,      setEmail]      = useState("james@brokergroup.com.au");
  const [business,   setBusiness]   = useState("JB Mortgage Solutions");
  const [aggregator, setAggregator] = useState("AFG");
  const [asic,       setAsic]       = useState("123456789");

  // Notification prefs
  const [prefs, setPrefs] = useState({
    missingTrail: true,
    clawbacks:    true,
    weeklyReport: true,
    monthlyPack:  false,
    concentrationWarning: true,
    trailDropAlerts: true,
  });
  const togglePref = (k) => setPrefs(p => ({ ...p, [k]: !p[k] }));

  const handleSave = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    onToast("Settings saved successfully");
  };

  useEffect(() => {
    const h = (e) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  const TABS = [
    { id:"profile",       label:"Profile"       },
    { id:"notifications", label:"Notifications" },
    { id:"subscription",  label:"Subscription"  },
    { id:"data",          label:"Data & Privacy"},
  ];

  const inputStyle = {
    width:"100%", boxSizing:"border-box", padding:"9px 12px",
    border:`1px solid ${T.border}`, borderRadius:8,
    background:T.bg, color:T.text, fontSize:13, outline:"none",
    fontFamily:"inherit", transition:"border-color 0.15s",
  };

  const Toggle = ({ on, onChange, label, sub }) => (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"11px 0", borderBottom:`1px solid ${T.border}` }}>
      <div>
        <div style={{ fontSize:13, fontWeight:500, color:T.text }}>{label}</div>
        {sub && <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>{sub}</div>}
      </div>
      <div onClick={onChange}
        style={{ width:42, height:24, borderRadius:12, background:on?T.teal:T.dim, cursor:"pointer", position:"relative", transition:"background 0.2s", flexShrink:0, marginLeft:16 }}>
        <div style={{ position:"absolute", top:3, left:on?20:3, width:18, height:18, borderRadius:"50%", background:"#fff", transition:"left 0.2s", boxShadow:"0 1px 3px rgba(0,0,0,0.2)" }}/>
      </div>
    </div>
  );

  return (
    <div style={{ position:"absolute", inset:0, background:"rgba(15,23,42,0.52)", zIndex:200, display:"flex", alignItems:"center", justifyContent:"center" }}
         onClick={onClose}>
      <div style={{ background:"#fff", borderRadius:16, width:580, maxWidth:"calc(100% - 32px)", maxHeight:"calc(100vh - 48px)", display:"flex", flexDirection:"column", boxShadow:"0 24px 60px rgba(0,0,0,0.18)" }}
           onClick={e => e.stopPropagation()}>

        {/* Modal header */}
        <div style={{ padding:"22px 28px 0", display:"flex", justifyContent:"space-between", alignItems:"center", flexShrink:0 }}>
          <div style={{ fontSize:17, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>Settings</div>
          <button onClick={onClose} style={{ background:"transparent", border:"none", color:T.muted, cursor:"pointer", padding:4, display:"flex", borderRadius:6 }}><X size={18}/></button>
        </div>

        {/* Tab row */}
        <div style={{ display:"flex", gap:2, padding:"14px 28px 0", borderBottom:`1px solid ${T.border}`, flexShrink:0 }}>
          {TABS.map(t => (
            <button key={t.id} onClick={() => setTab(t.id)}
              style={{ padding:"8px 14px", border:"none", background:"transparent", fontSize:12, fontWeight:tab===t.id?700:400, color:tab===t.id?T.teal:T.muted, cursor:"pointer", fontFamily:"inherit", borderBottom:`2px solid ${tab===t.id?T.teal:"transparent"}`, marginBottom:-1, transition:"all 0.15s" }}>
              {t.label}
            </button>
          ))}
        </div>

        {/* Tab content */}
        <div style={{ flex:1, overflowY:"auto", padding:"22px 28px" }}>

          {/* ── PROFILE ── */}
          {tab === "profile" && (
            <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
              <div style={{ display:"flex", alignItems:"center", gap:14, marginBottom:6 }}>
                <div style={{ width:52, height:52, borderRadius:"50%", background:`linear-gradient(135deg,${T.teal},${T.blue})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:18, fontWeight:700, color:"#fff" }}>JB</div>
                <div>
                  <div style={{ fontSize:14, fontWeight:600, color:T.text }}>James Broker</div>
                  <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>Pro Plan · Member since Jan 2024</div>
                </div>
              </div>
              {[
                { label:"Full Name",       val:name,       set:setName       },
                { label:"Email Address",   val:email,      set:setEmail      },
                { label:"Business Name",   val:business,   set:setBusiness   },
                { label:"ASIC Number",     val:asic,       set:setAsic       },
              ].map((f,i) => (
                <div key={i}>
                  <div style={{ fontSize:11, fontWeight:600, color:T.text, marginBottom:5, letterSpacing:"0.02em" }}>{f.label}</div>
                  <input value={f.val} onChange={e => f.set(e.target.value)} style={inputStyle}
                    onFocus={e => e.target.style.borderColor = T.teal}
                    onBlur={e  => e.target.style.borderColor = T.border}/>
                </div>
              ))}
              <div>
                <div style={{ fontSize:11, fontWeight:600, color:T.text, marginBottom:5 }}>Aggregator</div>
                <select value={aggregator} onChange={e => setAggregator(e.target.value)} style={{ ...inputStyle, cursor:"pointer" }}>
                  {["AFG","Connective","Finsure","SFG","Choice","FAST","Loan Market","Outsource Financial"].map(a => (
                    <option key={a} value={a}>{a}</option>
                  ))}
                </select>
              </div>
            </div>
          )}

          {/* ── NOTIFICATIONS ── */}
          {tab === "notifications" && (
            <div>
              <div style={{ fontSize:12, color:T.muted, marginBottom:14, lineHeight:"1.6" }}>
                Choose which alerts and reports TrailIQ sends you. All email notifications are sent to <strong style={{ color:T.text }}>{email}</strong>.
              </div>
              <Toggle on={prefs.missingTrail}         onChange={() => togglePref("missingTrail")}         label="Missing Trail Alerts"         sub="Notify when loan accounts disappear from your statement"/>
              <Toggle on={prefs.clawbacks}            onChange={() => togglePref("clawbacks")}            label="Clawback Notifications"        sub="Alert when a clawback is deducted from your income"/>
              <Toggle on={prefs.concentrationWarning} onChange={() => togglePref("concentrationWarning")} label="Concentration Risk Warning"    sub="Alert when a lender exceeds 25% of your trail book"/>
              <Toggle on={prefs.trailDropAlerts}      onChange={() => togglePref("trailDropAlerts")}      label="Unusual Trail Drop Alerts"     sub="Notify when a lender's trail drops more than 10% MoM"/>
              <Toggle on={prefs.weeklyReport}         onChange={() => togglePref("weeklyReport")}         label="Weekly Portfolio Summary"      sub="Short email summary every Monday morning"/>
              <Toggle on={prefs.monthlyPack}          onChange={() => togglePref("monthlyPack")}          label="Monthly Report Auto-Send"      sub="Receive full report pack on the 1st of each month"/>
            </div>
          )}

          {/* ── SUBSCRIPTION ── */}
          {tab === "subscription" && (
            <div style={{ display:"flex", flexDirection:"column", gap:16 }}>
              <div style={{ background:`${T.teal}08`, border:`1.5px solid ${T.teal}30`, borderRadius:12, padding:"18px" }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
                  <div>
                    <div style={{ fontSize:14, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>Pro Plan</div>
                    <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>Active · Renews 1 June 2025</div>
                  </div>
                  <div style={{ fontSize:22, fontWeight:700, color:T.teal, fontFamily:"Sora,sans-serif" }}>$79<span style={{ fontSize:12, fontWeight:400, color:T.muted }}>/mo</span></div>
                </div>
                <div style={{ display:"flex", gap:8, flexWrap:"wrap" }}>
                  {["Unlimited uploads","AI insights","All reports","Missing trail detection","Day-normalisation"].map((f,i) => (
                    <span key={i} style={{ background:`${T.teal}15`, color:T.teal, fontSize:10, fontWeight:600, padding:"3px 9px", borderRadius:20 }}>{f}</span>
                  ))}
                </div>
              </div>

              <div style={{ background:T.bg, borderRadius:10, padding:"15px" }}>
                <div style={{ fontSize:12, fontWeight:600, color:T.text, marginBottom:10 }}>Payment Method</div>
                <div style={{ display:"flex", alignItems:"center", gap:10 }}>
                  <div style={{ width:36, height:24, borderRadius:4, background:"#1A1F71", display:"flex", alignItems:"center", justifyContent:"center", fontSize:9, fontWeight:800, color:"#fff", letterSpacing:"0.05em" }}>VISA</div>
                  <span style={{ fontSize:13, color:T.text }}>Visa ending in <strong>4242</strong></span>
                  <span style={{ fontSize:11, color:T.muted }}>· Expires 08/27</span>
                </div>
              </div>

              <div style={{ display:"flex", gap:10 }}>
                <button onClick={() => onToast("Redirecting to billing portal…")}
                  style={{ flex:1, background:T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:"9px", fontSize:13, fontWeight:500, color:T.muted, cursor:"pointer", fontFamily:"inherit" }}>
                  Update Payment
                </button>
                <button onClick={() => onToast("Opening upgrade options…")}
                  style={{ flex:1, background:T.purple, color:"#fff", border:"none", borderRadius:8, padding:"9px", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit" }}>
                  Upgrade to Enterprise
                </button>
              </div>

              <button onClick={() => onToast("Cancellation request sent — check your email")}
                style={{ background:"transparent", color:T.red, border:`1px solid ${T.red}40`, borderRadius:8, padding:"9px", fontSize:12, cursor:"pointer", fontFamily:"inherit", fontWeight:500 }}>
                Cancel Subscription
              </button>
            </div>
          )}

          {/* ── DATA & PRIVACY ── */}
          {tab === "data" && (
            <div style={{ display:"flex", flexDirection:"column", gap:14 }}>
              <div style={{ fontSize:12, color:T.muted, lineHeight:"1.65" }}>
                Manage your data, exports, and account privacy settings.
              </div>
              {[
                { label:"Export All Data",         sub:"Download all your statements and analysis as a ZIP file",        btn:"Export ZIP",    col:T.blue,   action:"Preparing data export — you'll receive a download link by email" },
                { label:"Download Account Data",   sub:"Get a copy of your profile, settings and billing history",       btn:"Download",     col:T.teal,   action:"Account data download prepared — check your email" },
                { label:"Clear Analysis History",  sub:"Remove all uploaded statements and computed analysis data",       btn:"Clear History", col:T.gold,   action:"Analysis history cleared" },
                { label:"Delete Account",          sub:"Permanently delete your account and all associated data",         btn:"Delete",       col:T.red,    action:"Deletion request submitted — check your email to confirm" },
              ].map((row, i) => (
                <div key={i} style={{ display:"flex", justifyContent:"space-between", alignItems:"center", padding:"13px 15px", background:T.bg, borderRadius:10, border:`1px solid ${T.border}` }}>
                  <div>
                    <div style={{ fontSize:13, fontWeight:500, color:T.text }}>{row.label}</div>
                    <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>{row.sub}</div>
                  </div>
                  <button onClick={() => { onToast(row.action); }}
                    style={{ background:`${row.col}15`, color:row.col, border:`1px solid ${row.col}35`, borderRadius:7, padding:"6px 14px", fontSize:11, fontWeight:600, cursor:"pointer", fontFamily:"inherit", flexShrink:0, marginLeft:12 }}>
                    {row.btn}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        {(tab === "profile" || tab === "notifications") && (
          <div style={{ padding:"16px 28px", borderTop:`1px solid ${T.border}`, display:"flex", justifyContent:"flex-end", gap:10, flexShrink:0 }}>
            <button onClick={onClose}
              style={{ background:"transparent", color:T.muted, border:`1px solid ${T.border}`, borderRadius:8, padding:"8px 18px", fontSize:12, cursor:"pointer", fontFamily:"inherit" }}>
              Cancel
            </button>
            <button onClick={handleSave}
              style={{ background:saved?T.green:T.teal, color:"#fff", border:"none", borderRadius:8, padding:"8px 22px", fontSize:12, fontWeight:600, cursor:"pointer", fontFamily:"inherit", transition:"background 0.2s", display:"flex", alignItems:"center", gap:6 }}>
              {saved ? <><CheckCircle size={13}/> Saved!</> : "Save Changes"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
};


// ─────────────────────────────────────────────
// NAV + TITLES
// ─────────────────────────────────────────────
const NAV = [
  { id:"dashboard", label:"Overview",        icon:<LayoutDashboard size={16}/>, badge:null },
  { id:"analysis",  label:"Trail Analysis",  icon:<TrendingUp size={16}/>,      badge:null },
  { id:"accounts",  label:"Loan Accounts",   icon:<FileText size={16}/>,        badge:null },
  { id:"retention", label:"Client Retention",icon:<Shield size={16}/>,          badge:null },
  { id:"alerts",    label:"Alerts",          icon:<Bell size={16}/>,            badge:4    },
  { id:"insights",  label:"AI Insights",     icon:<Sparkles size={16}/>,        badge:null },
  { id:"reports",   label:"Reports",         icon:<Download size={16}/>,        badge:null },
];

const TITLES = {
  dashboard:"Portfolio Overview",
  analysis:"Trail Analysis",
  accounts:"Loan Accounts",
  alerts:"Alerts & Notifications",
  insights:"AI Insights",
  reports:"Reports & Exports",
};

// ─────────────────────────────────────────────
// ROOT APP
// ─────────────────────────────────────────────
export default function TrailIQ() {
  const [view,          setView]          = useState("dashboard");
  const [showUpload,    setShowUpload]    = useState(false);
  const [showMonthPicker,setShowMonthPicker] = useState(false);
  const [showNotifs,    setShowNotifs]    = useState(false);
  const [selectedMonth, setSelectedMonth] = useState("Aug 2025");
  const [readNotifs,    setReadNotifs]    = useState(new Set());
  const [dismissedAlerts, setDismissedAlerts] = useState(new Set());
  const [dismissedInsights, setDismissedInsights] = useState(new Set());
  const [autoSend,      setAutoSend]      = useState(false);
  const [toast,         setToast]         = useState(null);
  const [showUpgrade,   setShowUpgrade]   = useState(false);
  const [showSettings,  setShowSettings]  = useState(false);
  const [dataVer,       setDataVer]       = useState(0);


  const unreadCount = ALERTS.filter(a => !readNotifs.has(a.id)).length;


  // ── Real data loader: called when CSV is successfully parsed ──────────────
  const handleDataLoaded = (parsed) => {
    // Update global data arrays
    LOANS   = parsed.loans;
    lenders = parsed.lenders;

    // Slot total trail into the detected month
    const mIdx = MONTH_OPTIONS.indexOf(parsed.detectedMonth);
    const slot = mIdx >= 0 ? mIdx : MONTH_OPTIONS.length - 1;
    const daysInMonth = [30,31,31,30,31,30,31,31,28,31,30,31];
    trailHistory = trailHistory.map((m, i) =>
      i === slot
        ? { ...m, gross: parsed.totalTrail, net: Math.round(parsed.totalTrail * 0.975), loans: parsed.totalLoans, days: daysInMonth[i] }
        : m
    );

    // Update MONTH_DATA for the detected month
    MONTH_DATA[parsed.detectedMonth] = {
      trail:  parsed.totalTrail,
      prev:   0,
      loans:  parsed.totalLoans,
      health: Math.min(100, 40 + parsed.lendersCount * 8),
      alerts: 0,
    };

    // Recompute normalised history
    recomputeNormHistory();

    // Auto-generate alerts from the data
    ALERTS = [];
    parsed.lenders.forEach(l => {
      if (l.pct > 25)
        ALERTS.push({ id: ALERTS.length+1, sev:"medium", title:`${l.name} Concentration Warning`,
          desc:`${l.name} represents ${l.pct}% of total trail — above the 25% safe threshold.`, lender:l.name, amount:null });
    });
    const missing = LOANS.filter(l => l.status === "missing");
    if (missing.length)
      ALERTS.push({ id: ALERTS.length+1, sev:"high",
        title:`${missing.length} Missing Loan${missing.length>1?"s":""} Detected`,
        desc:`${missing.length} account${missing.length>1?"s":""} show no trail income this period.`,
        lender: missing[0].lender, amount: -missing.reduce((s,l) => s+l.trail, 0) });

    MONTH_DATA[parsed.detectedMonth].alerts = ALERTS.length;
    setSelectedMonth(parsed.detectedMonth);
    setDataVer(v => v + 1);
    setToast({ msg:`✓ ${parsed.totalLoans} loans loaded — $${parsed.totalTrail.toLocaleString()} trail`, ok:true });
  };

  // Escape closes any open overlay
  useEffect(() => {
    const h = (e) => {
      if (e.key === "Escape") {
        setShowUpload(false);
        setShowMonthPicker(false);
        setShowNotifs(false);
        setShowUpgrade(false);
        setShowSettings(false);
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, []);

  // Toast auto-dismiss after 3 s
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Load fonts
  useEffect(() => {
    const link = document.createElement("link");
    link.rel  = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Sora:wght@400;500;600;700;800&family=DM+Sans:opsz,wght@9..40,300;9..40,400;9..40,500;9..40,600&display=swap";
    document.head.appendChild(link);
    return () => { try { document.head.removeChild(link); } catch (_) {} };
  }, []);

  const handleMarkRead   = (id) => setReadNotifs(prev => new Set([...prev, id]));
  const handleMarkAllRead = () => setReadNotifs(new Set(ALERTS.map(a => a.id)));
  const handleDismissAlert   = (id) => setDismissedAlerts(prev => new Set([...prev, id]));
  const handleDismissInsight = (id) => setDismissedInsights(prev => new Set([...prev, id]));

  return (
    <div style={{ display:"flex", height:"100vh", minHeight:600, background:T.bg, fontFamily:"'DM Sans',sans-serif", color:T.text, fontSize:14, overflow:"hidden", position:"relative" }}>
      <style>{`
        @keyframes fadeUp  { from { opacity:0; transform:translateY(14px); } to { opacity:1; transform:translateY(0); } }
        @keyframes blink   { 0%,100%{opacity:1} 50%{opacity:.4} }
        @keyframes spin    { from { transform:rotate(0deg); } to { transform:rotate(360deg); } }
        @keyframes slideUp { from { opacity:0; transform:translateX(-50%) translateY(12px); } to { opacity:1; transform:translateX(-50%) translateY(0); } }
        ::-webkit-scrollbar { width:5px; }
        ::-webkit-scrollbar-track { background:transparent; }
        ::-webkit-scrollbar-thumb { background:rgba(0,0,0,0.15); border-radius:3px; }
        input::placeholder { color:#94A3B8; }
        button { cursor:pointer; }
      `}</style>

      {/* ── SIDEBAR ── */}
      <div style={{ width:216, flexShrink:0, background:T.sidebar, borderRight:`1px solid ${T.border}`, display:"flex", flexDirection:"column", padding:"22px 0", overflowY:"auto", boxShadow:"2px 0 8px rgba(0,0,0,0.04)", zIndex:10 }}>
        <div style={{ padding:"0 18px 22px", borderBottom:`1px solid ${T.border}` }}>
          <div style={{ display:"flex", alignItems:"center", gap:10 }}>
            <div style={{ width:34, height:34, borderRadius:9, background:`linear-gradient(135deg, ${T.teal}, ${T.blue})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:17, fontWeight:800, fontFamily:"Sora,sans-serif", color:"#fff", flexShrink:0 }}>T</div>
            <div>
              <div style={{ fontSize:16, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif", letterSpacing:"-0.02em", lineHeight:1 }}>TrailIQ</div>
              <div style={{ fontSize:10, color:T.muted, marginTop:2 }}>for Brokers · Pro</div>
            </div>
          </div>
        </div>

        <nav style={{ flex:1, padding:"14px 8px", display:"flex", flexDirection:"column", gap:2 }}>
          {NAV.map(item => (
            <button key={item.id} onClick={() => { setView(item.id); setShowMonthPicker(false); setShowNotifs(false); }}
              style={{ display:"flex", alignItems:"center", gap:10, padding:"9px 12px", borderRadius:8, border:"none", cursor:"pointer", width:"100%", textAlign:"left", background:view===item.id ? `${T.teal}15` : "transparent", color:view===item.id ? T.teal : T.muted, fontWeight:view===item.id ? 600 : 400, fontSize:13, fontFamily:"inherit", position:"relative", transition:"all 0.15s" }}
              onMouseEnter={e => { if (view!==item.id) { e.currentTarget.style.background = "rgba(0,0,0,0.04)"; e.currentTarget.style.color = T.text; }}}
              onMouseLeave={e => { if (view!==item.id) { e.currentTarget.style.background = "transparent"; e.currentTarget.style.color = T.muted; }}}>
              {view===item.id && <div style={{ position:"absolute", left:0, top:"22%", bottom:"22%", width:2.5, background:T.teal, borderRadius:"0 2px 2px 0" }}/>}
              {item.icon}
              <span style={{ flex:1 }}>{item.label}</span>
              {item.id === "alerts" && ALERTS.filter(a => !dismissedAlerts.has(a.id)).length > 0 && (
                <span style={{ background:T.red, color:"#fff", borderRadius:20, fontSize:10, fontWeight:700, padding:"1px 6px", animation:"blink 2.5s infinite" }}>
                  {ALERTS.filter(a => !dismissedAlerts.has(a.id)).length}
                </span>
              )}
            </button>
          ))}
        </nav>

        <div style={{ margin:"0 8px 14px", background:"linear-gradient(135deg, #EDE9FE, #EFF6FF)", border:"1px solid #DDD6FE", borderRadius:10, padding:"13px 14px" }}>
          <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:5 }}>
            <Zap size={13} color={T.purple}/>
            <span style={{ fontSize:12, fontWeight:700, color:T.text }}>Enterprise Plan</span>
          </div>
          <div style={{ fontSize:11, color:T.muted, marginBottom:10, lineHeight:"1.5" }}>Unlock benchmarking, forecasting & CRM sync</div>
          <button
            onClick={() => setShowUpgrade(true)}
            style={{ width:"100%", background:T.purple, color:"#fff", border:"none", borderRadius:7, padding:"9px", fontSize:12, fontWeight:600, fontFamily:"inherit", cursor:"pointer", transition:"opacity 0.15s" }}
            onMouseEnter={e => e.currentTarget.style.opacity = "0.88"}
            onMouseLeave={e => e.currentTarget.style.opacity = "1"}>
            🚀 Upgrade Now
          </button>
        </div>

        <div style={{ padding:"13px 16px", borderTop:`1px solid ${T.border}`, display:"flex", alignItems:"center", gap:10 }}>
          <div style={{ width:32, height:32, borderRadius:"50%", background:`linear-gradient(135deg, ${T.teal}, ${T.blue})`, display:"flex", alignItems:"center", justifyContent:"center", fontSize:12, fontWeight:700, color:"#fff", flexShrink:0 }}>JB</div>
          <div style={{ flex:1, minWidth:0 }}>
            <div style={{ fontSize:12, fontWeight:600, color:T.text }}>James Broker</div>
            <div style={{ fontSize:10, color:T.muted }}>AFG Aggregator</div>
          </div>
          <button
            onClick={() => setShowSettings(true)}
            title="Settings"
            style={{ background:T.bg, border:`1px solid ${T.border}`, cursor:"pointer", padding:"6px 7px", display:"flex", alignItems:"center", justifyContent:"center", borderRadius:7, color:T.muted, transition:"all 0.15s", flexShrink:0 }}
            onMouseEnter={e => { e.currentTarget.style.background = `${T.teal}12`; e.currentTarget.style.borderColor = T.teal; e.currentTarget.style.color = T.teal; }}
            onMouseLeave={e => { e.currentTarget.style.background = T.bg; e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.muted; }}>
            <Settings size={15}/>
          </button>
        </div>
      </div>

      {/* ── MAIN ── */}
      <div style={{ flex:1, display:"flex", flexDirection:"column", minWidth:0, position:"relative" }}>

        {/* Header */}
        <div style={{ padding:"14px 26px", borderBottom:`1px solid ${T.border}`, display:"flex", alignItems:"center", justifyContent:"space-between", background:T.surface, flexShrink:0, boxShadow:"0 1px 4px rgba(0,0,0,0.04)", position:"relative", zIndex:20 }}>
          <div>
            <h1 style={{ fontSize:18, fontWeight:700, margin:0, fontFamily:"Sora,sans-serif", color:T.text, letterSpacing:"-0.01em" }}>{TITLES[view]}</h1>
            <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>AFG Commission Statement · {selectedMonth}</div>
          </div>

          <div style={{ display:"flex", gap:10, alignItems:"center" }}>
            {/* Upload button */}
            <button onClick={() => { setShowUpload(true); setShowMonthPicker(false); setShowNotifs(false); }}
              style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:"7px 13px", color:T.muted, fontSize:12, display:"flex", alignItems:"center", gap:6, fontFamily:"inherit", transition:"all 0.15s" }}
              onMouseEnter={e => { e.currentTarget.style.borderColor = T.teal; e.currentTarget.style.color = T.teal; }}
              onMouseLeave={e => { e.currentTarget.style.borderColor = T.border; e.currentTarget.style.color = T.muted; }}>
              <Upload size={12}/> Upload Report
            </button>

            {/* Month picker */}
            <div style={{ position:"relative" }}>
              <button onClick={() => { setShowMonthPicker(!showMonthPicker); setShowNotifs(false); }}
                style={{ background: showMonthPicker ? `${T.teal}12` : T.surface, border:`1px solid ${showMonthPicker ? T.teal : T.border}`, borderRadius:8, padding:"7px 13px", color: showMonthPicker ? T.teal : T.muted, fontSize:12, display:"flex", alignItems:"center", gap:5, fontFamily:"inherit", transition:"all 0.15s" }}>
                📅 {selectedMonth} <ChevronDown size={12} style={{ transition:"transform 0.2s", transform: showMonthPicker ? "rotate(180deg)" : "none" }}/>
              </button>
              {showMonthPicker && (
                <div style={{ position:"absolute", top:"calc(100% + 6px)", right:0, background:"#fff", border:`1px solid ${T.border}`, borderRadius:12, boxShadow:"0 8px 28px rgba(0,0,0,0.12)", zIndex:100, width:190, padding:6, overflow:"hidden" }}>
                  <div style={{ fontSize:10, color:T.muted, fontWeight:600, padding:"4px 10px 6px", letterSpacing:"0.06em", textTransform:"uppercase" }}>Select Month</div>
                  {MONTH_OPTIONS.map(m => (
                    <button key={m} onClick={() => { setSelectedMonth(m); setShowMonthPicker(false); setToast(`Viewing data for ${m}`); }}
                      style={{ display:"block", width:"100%", textAlign:"left", padding:"8px 12px", borderRadius:8, border:"none", background: selectedMonth===m ? `${T.teal}12` : "transparent", color: selectedMonth===m ? T.teal : T.text, fontSize:13, fontFamily:"inherit", fontWeight: selectedMonth===m ? 600 : 400, cursor:"pointer", transition:"background 0.1s" }}
                      onMouseEnter={e => { if (selectedMonth!==m) e.currentTarget.style.background = T.bg; }}
                      onMouseLeave={e => { if (selectedMonth!==m) e.currentTarget.style.background = "transparent"; }}>
                      {selectedMonth===m && <span style={{ marginRight:6 }}>✓</span>}{m}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Notification bell */}
            <div style={{ position:"relative" }}>
              <button onClick={() => { setShowNotifs(!showNotifs); setShowMonthPicker(false); }}
                style={{ width:34, height:34, borderRadius:8, background: showNotifs ? `${T.teal}12` : T.bg, border:`1px solid ${showNotifs ? T.teal : T.border}`, display:"flex", alignItems:"center", justifyContent:"center", color: showNotifs ? T.teal : T.muted, transition:"all 0.15s" }}>
                <Bell size={15}/>
              </button>
              {unreadCount > 0 && (
                <div style={{ position:"absolute", top:-4, right:-4, background:T.red, color:"#fff", borderRadius:"50%", width:16, height:16, fontSize:9, fontWeight:700, display:"flex", alignItems:"center", justifyContent:"center", animation:"blink 2s infinite", pointerEvents:"none" }}>
                  {unreadCount}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Page content */}
        <div style={{ flex:1, overflowY:"auto", padding:"22px 26px", position:"relative" }}
             onClick={() => { setShowMonthPicker(false); }}>
          {view === "dashboard" && <DashboardView setView={setView} selectedMonth={selectedMonth}/>}
          {view === "analysis"  && <AnalysisView selectedMonth={selectedMonth}/>}
          {view === "accounts"  && <AccountsView/>}
          {view === "alerts"    && <AlertsView    dismissed={dismissedAlerts}   onDismiss={handleDismissAlert}/>}
          {view === "insights"  && <InsightsView  dismissed={dismissedInsights} onDismiss={handleDismissInsight}/>}
          {view === "retention" && <RetentionView/>}
        {view === "reports"   && <ReportsView   autoSend={autoSend} setAutoSend={setAutoSend} onToast={setToast}/>}
        </div>

        {/* Notifications panel (inside main, positioned from top-right of header) */}
        {showNotifs && (
          <NotificationsPanel
            readIds={readNotifs}
            onMarkRead={handleMarkRead}
            onMarkAllRead={handleMarkAllRead}
            onClose={() => setShowNotifs(false)}
            onNavigate={(v) => { setView(v); setShowNotifs(false); }}
          />
        )}

        {/* Toast */}
        {toast && <Toast message={toast} onClose={() => setToast(null)}/>}
      </div>

      {/* Upload modal (full-app overlay) */}
      {showUpload   && <UploadModal   onClose={() => setShowUpload(false)} onDataLoaded={handleDataLoaded}/>}

      {/* Upgrade modal */}
      {showUpgrade  && <UpgradeModal  onClose={() => setShowUpgrade(false)}  onToast={setToast}/>}

      {/* Settings modal */}
      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} onToast={setToast}/>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// RETENTION VIEW — Client At-Risk Action Centre
// ─────────────────────────────────────────────────────────────────────────────
const RetentionView = () => {
  const [activeTab, setActiveTab] = useState("all");

  const LATEST = "Aug 2025";
  const PREV   = "Jul 2025";

  const latestLoans = LOANS.filter(l => l.month === LATEST);
  const prevLoans   = LOANS.filter(l => l.month === PREV);
  const latestIds   = new Set(latestLoans.map(l => l.id));

  const parseMonths = (d) => {
    if (!d) return null;
    const p = d.split(" ");
    if (p.length < 3) return null;
    const mm = {Jan:0,Feb:1,Mar:2,Apr:3,May:4,Jun:5,Jul:6,Aug:7,Sep:8,Oct:9,Nov:10,Dec:11};
    return Math.round((new Date(2025,7,31) - new Date(+p[2], mm[p[1]], +p[0])) / (1000*60*60*24*30.4));
  };

  const zeroTrail  = latestLoans.filter(l => l.trail === 0 && l.balance > 0)
    .map(l => ({ ...l, urgency:"critical", reason:"Zero trail income this period", action:"Call lender — may be discharged or in arrears" }));
  const churned    = prevLoans.filter(l => !latestIds.has(l.id))
    .map(l => ({ ...l, urgency:"high", reason:"Present in Jul 2025 but absent in Aug 2025", action:"Client may have refinanced elsewhere — call now" }));
  const lowBal     = latestLoans.filter(l => l.trail > 0 && l.balance > 0 && l.balance < 150000)
    .map(l => ({ ...l, urgency:"medium", reason:`Balance $${l.balance.toLocaleString()} — approaching payoff`, action:"Start refinance conversation before they pay off" }));
  const rateReview = latestLoans.filter(l => l.trail > 0 && l.balance >= 150000 && (parseMonths(l.settleDate) || 0) >= 24)
    .map(l => ({ ...l, urgency:"opportunity", reason:`Settled ${parseMonths(l.settleDate)} months ago — likely on old rate`, action:"Offer rate review / refinance" }));

  const allRisk = [
    ...zeroTrail,
    ...churned,
    ...lowBal.filter(l => !zeroTrail.find(z => z.id === l.id)),
    ...rateReview.filter(l => !lowBal.find(z => z.id === l.id) && !zeroTrail.find(z => z.id === l.id)),
  ];

  const TABS = [
    { id:"all",         label:"All Actions",   count:allRisk.length,    color:T.text    },
    { id:"critical",    label:"⚡ Zero Trail",  count:zeroTrail.length,  color:T.red     },
    { id:"high",        label:"🔴 Churned",     count:churned.length,    color:"#F97316" },
    { id:"medium",      label:"🟡 Low Balance", count:lowBal.length,     color:T.gold    },
    { id:"opportunity", label:"💡 Rate Review", count:rateReview.length, color:T.green   },
  ];

  const displayed = activeTab === "all" ? allRisk : allRisk.filter(l => l.urgency === activeTab);

  const URG = {
    critical:    { bg:"#FEF2F2", border:"#FECACA", badge:"#EF4444", label:"IMMEDIATE"   },
    high:        { bg:"#FFF7ED", border:"#FED7AA", badge:"#F97316", label:"HIGH"        },
    medium:      { bg:"#FEFCE8", border:"#FEF08A", badge:"#EAB308", label:"REVIEW"      },
    opportunity: { bg:"#F0FDF4", border:"#BBF7D0", badge:"#22C55E", label:"OPPORTUNITY" },
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", gap:14, height:"100%" }}>

      {/* Header */}
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", flexShrink:0 }}>
        <div>
          <div style={{ fontSize:18, fontWeight:700, color:T.text, fontFamily:"Sora,sans-serif" }}>Client Retention Centre</div>
          <div style={{ fontSize:12, color:T.muted, marginTop:3 }}>Identify at-risk clients before you lose their trail income · Based on RCTI Aug 2025</div>
        </div>
        <div style={{ fontSize:11, color:T.muted, background:T.surface, border:`1px solid ${T.border}`, borderRadius:8, padding:"6px 12px", flexShrink:0 }}>
          Latest: <strong style={{ color:T.text }}>Aug 2025</strong> · <strong style={{ color:T.text }}>{allRisk.length}</strong> clients need attention
        </div>
      </div>

      {/* How to use — tips at top */}
      <div style={{ background:`${T.teal}0A`, border:`1px solid ${T.teal}30`, borderRadius:12, padding:"12px 18px", flexShrink:0 }}>
        <div style={{ fontSize:12, fontWeight:700, color:T.teal, marginBottom:7 }}>💡 How to use this page</div>
        <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:"5px 24px", fontSize:11, color:T.muted, lineHeight:1.6 }}>
          <div>• <strong style={{ color:T.text }}>Zero Trail:</strong> Call lender — loan may be discharged or in arrears</div>
          <div>• <strong style={{ color:T.text }}>Low Balance:</strong> Contact client for a refinance conversation before they pay off</div>
          <div>• <strong style={{ color:T.text }}>Churned:</strong> Client likely refinanced elsewhere — reach out immediately</div>
          <div>• <strong style={{ color:T.text }}>Rate Review:</strong> Clients on 2+ year old rates may save money by refinancing with you</div>
        </div>
      </div>

      {/* Summary tiles */}
      <div style={{ display:"grid", gridTemplateColumns:"repeat(4,1fr)", gap:12, flexShrink:0 }}>
        {[
          { label:"Zero Trail",     val:zeroTrail.length,  sub:`$${zeroTrail.reduce((s,l)=>s+(l.balance||0),0).toLocaleString()} at risk`, color:T.red     },
          { label:"Churned",        val:churned.length,    sub:`$${churned.reduce((s,l)=>s+l.trail,0).toFixed(0)} trail lost`,              color:"#F97316"  },
          { label:"Low Balance",    val:lowBal.length,     sub:"Approaching payoff",                                                        color:T.gold    },
          { label:"Rate Review Due",val:rateReview.length, sub:"Settled 2+ years ago",                                                      color:T.green   },
        ].map((t,i) => (
          <div key={i} style={{ background:T.surface, border:`1px solid ${T.border}`, borderRadius:12, padding:"14px 16px" }}>
            <div style={{ fontSize:26, fontWeight:800, color:t.color, fontFamily:"Sora,sans-serif", lineHeight:1 }}>{t.val}</div>
            <div style={{ fontSize:12, fontWeight:600, color:T.text, marginTop:6 }}>{t.label}</div>
            <div style={{ fontSize:11, color:T.muted, marginTop:2 }}>{t.sub}</div>
          </div>
        ))}
      </div>

      {/* Tab filter */}
      <div style={{ display:"flex", gap:8, flexWrap:"wrap", flexShrink:0 }}>
        {TABS.map(t => (
          <button key={t.id} onClick={() => setActiveTab(t.id)}
            style={{ padding:"6px 14px", borderRadius:20, fontSize:12, fontWeight:activeTab===t.id?700:400,
              border:`1.5px solid ${activeTab===t.id ? t.color : T.border}`,
              background:activeTab===t.id ? `${t.color}15` : T.surface,
              color:activeTab===t.id ? t.color : T.muted, cursor:"pointer", fontFamily:"inherit" }}>
            {t.label} <span style={{ fontWeight:700 }}>({t.count})</span>
          </button>
        ))}
      </div>

      {/* Client action cards */}
      <div style={{ flex:1, overflowY:"auto", display:"flex", flexDirection:"column", gap:10 }}>
        {displayed.length === 0 ? (
          <div style={{ textAlign:"center", padding:"40px 20px", color:T.muted, fontSize:13 }}>
            ✅ No clients in this category for the current period.
          </div>
        ) : displayed.map((l, i) => {
          const cfg = URG[l.urgency] || URG.medium;
          const mo  = parseMonths(l.settleDate);
          return (
            <div key={`${l.id}-${i}`} style={{ background:cfg.bg, border:`1px solid ${cfg.border}`,
              borderRadius:12, padding:"13px 16px", display:"flex", alignItems:"flex-start", gap:14, flexShrink:0 }}>
              <div style={{ flexShrink:0, background:cfg.badge, color:"#fff", borderRadius:7,
                padding:"3px 8px", fontSize:9, fontWeight:800, letterSpacing:"0.06em", marginTop:2 }}>
                {cfg.label}
              </div>
              <div style={{ flex:1, minWidth:0 }}>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-start", gap:12, marginBottom:5 }}>
                  <div style={{ minWidth:0 }}>
                    <div style={{ fontSize:13, fontWeight:700, color:T.text }}>{l.client}</div>
                    <div style={{ fontSize:11, color:T.muted, marginTop:1 }}>
                      {l.lender} · <span style={{ fontFamily:"monospace" }}>{l.id}</span>
                      {mo != null && <span style={{ marginLeft:6 }}>· Settled {Math.floor(mo/12)}y {mo%12}m ago</span>}
                    </div>
                  </div>
                  <div style={{ textAlign:"right", flexShrink:0 }}>
                    <div style={{ fontSize:12, fontWeight:700, color:T.text }}>
                      {l.balance > 0 ? `$${l.balance.toLocaleString()}` : "—"} balance
                    </div>
                    <div style={{ fontSize:11, color:l.trail>0?T.green:T.red, marginTop:1 }}>
                      {l.trail > 0 ? `$${l.trail.toFixed(2)}/mo trail` : "No trail income"}
                    </div>
                  </div>
                </div>
                <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", gap:8, flexWrap:"wrap" }}>
                  <div style={{ fontSize:11, color:T.muted }}>⚠ {l.reason}</div>
                  <div style={{ fontSize:11, background:"rgba(0,0,0,0.06)", borderRadius:6,
                    padding:"3px 10px", color:T.text, fontWeight:500, flexShrink:0 }}>
                    💡 {l.action}
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};