/**
 * Structure Finder — a top-of-funnel decision tool for founders.
 *
 * A 5-question assessment recommends one of the 7 Indian legal structures, then
 * backs it with a "why this fits", a "why not the alternative", a full tax &
 * compliance breakdown and an interactive India tax calculator (TY 2026-27).
 * The recommendation and its alternative deep-link straight into the matching
 * entity-registration wizard (`/m/<slug>`), so the tool funnels into filing
 * rather than dead-ending on a result.
 *
 * Ported from the standalone marketing page into the app's own design tokens
 * and `AppShell`. The tax maths is unchanged from the source calculator.
 */
import { Link } from "@tanstack/react-router";
import {
  ArrowLeft,
  ArrowRight,
  Calculator,
  CheckCircle2,
  Info,
  Printer,
  RotateCcw,
  Scale,
  ShieldCheck,
  Sparkles,
  TrendingUp,
} from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";

/* -------------------------------------------------------------------------- */
/* Types                                                                      */
/* -------------------------------------------------------------------------- */

type EntityId =
  | "pvt_ltd"
  | "llp"
  | "proprietorship"
  | "partnership"
  | "trust"
  | "society"
  | "huf";

type Entity = {
  id: EntityId;
  name: string;
  shortName: string;
  tagline: string;
  act: string;
  defaultAlternative: EntityId;
  /** The entity-registration wizard this structure files through (`/m/<slug>`). */
  wizardSlug: string;
  highlights: { liability: string; identity: string };
  tax: { rateSummary: string; details: string[]; profitWithdrawal: string };
  compliance: { roc: string[]; incomeTax: string[]; other: string[] };
  costs: { totalRange: string };
  weaknesses: string[];
};

/* -------------------------------------------------------------------------- */
/* 1. Entity knowledge base (all 7 Indian structures, TY 2026-27)             */
/* -------------------------------------------------------------------------- */

const ENTITIES: Record<EntityId, Entity> = {
  pvt_ltd: {
    id: "pvt_ltd",
    name: "Private Limited Company",
    shortName: "Pvt Ltd",
    tagline:
      "Best for fast-growing businesses, raising investor funding, and building strong corporate trust.",
    act: "Companies Act, 2013",
    defaultAlternative: "llp",
    wizardSlug: "company",
    highlights: { liability: "Fully Protected (Limited)", identity: "Separate Legal Entity" },
    tax: {
      rateSummary:
        "22% flat tax u/s 200 (25.17% effective including surcharge & cess, no MAT) or 25% normal regime if turnover ≤ ₹400 Cr.",
      details: [
        "Most new and growing companies choose the 22% flat corporate rate u/s 200 (works out to ~25.17% total with surcharge and cess, with no Minimum Alternate Tax).",
        "Alternatively, companies with turnover up to ₹400 Cr can opt for the 25% normal tax rate plus surcharge and cess.",
        "Lower tax rate than LLPs/Partnerships when you keep profits inside the company to grow the business.",
      ],
      profitWithdrawal:
        "You can pay yourself a monthly director salary (taxed at your personal slab). If you take out leftover profits as dividends, those dividends are taxed again in your personal income tax return.",
    },
    compliance: {
      roc: [
        "Mandatory yearly audit by a Chartered Accountant—even if your sales are ₹0.",
        "Yearly government filings with the Registrar of Companies: Annual Financial Statements (Form AOC-4) and Annual Return (Form MGT-7 / MGT-7A).",
        "Yearly Director KYC (Form DIR-3 KYC), loan/deposit disclosure (Form DPT-3), and formal records of 4 Board Meetings + 1 Annual General Meeting.",
      ],
      incomeTax: [
        "Company Income Tax Return (ITR-6) must be filed every year by October 31.",
        "Tax Audit applies if yearly sales cross ₹1 Crore (or ₹10 Crore if 95%+ of transactions are digital).",
      ],
      other: [
        "GST registration and returns if your sales cross the GST limit (₹20L for services / ₹40L for goods) or you sell across states.",
        "TDS filings and PF/ESIC once your team grows.",
      ],
    },
    costs: { totalRange: "₹35,000 – ₹75,000+ / yr" },
    weaknesses: [
      "Requires a mandatory CA audit, 4 board meetings, and multiple yearly government filings—even if you make very little revenue.",
      "Costs noticeably more to maintain each year (₹35,000 – ₹75,000+/yr) compared to simpler setups.",
      "Taking out profits as dividends means paying tax twice (once by the company, and again in your personal tax return).",
      "Closing down a company later involves a formal, slow legal process.",
    ],
  },
  llp: {
    id: "llp",
    name: "Limited Liability Partnership (LLP)",
    shortName: "LLP",
    tagline:
      "Great balance of personal asset safety and simple compliance for 2 or more partners.",
    act: "LLP Act, 2008",
    defaultAlternative: "pvt_ltd",
    wizardSlug: "llp",
    highlights: { liability: "Protected (Limited)", identity: "Separate Legal Entity" },
    tax: {
      rateSummary: "Flat 30% + 4% cess (31.2% effective up to ₹1 Cr profit; 12% surcharge above ₹1 Cr).",
      details: [
        "The LLP pays a flat 30% tax plus 4% cess (31.2% total) on its net profit after paying partner salaries.",
        "If net taxable profit crosses ₹1 Crore, an extra 12% surcharge applies.",
        "No double tax: once the LLP pays its tax, partners do not pay tax again on their share of profits.",
      ],
      profitWithdrawal:
        "Working partners can draw monthly salary (within tax limits) and up to 12% interest on invested money. Remaining profit shared among partners is 100% tax-free in their personal hands.",
    },
    compliance: {
      roc: [
        "Just 2 main yearly government filings: Annual Return (Form 11 by May 30) and Statement of Accounts (Form 8 by October 30).",
        "Yearly KYC for partners (Form DIR-3 KYC). No mandatory board meetings or AGM required.",
        "No CA Statutory Audit needed unless your yearly sales cross ₹40 Lakhs OR partner capital crosses ₹25 Lakhs.",
      ],
      incomeTax: [
        "Yearly Income Tax Return (ITR-5) due by July 31 (or October 31 if an audit applies).",
        "Tax Audit applies if sales exceed ₹1 Crore (or ₹10 Crore if 95%+ digital).",
      ],
      other: [
        "GST registration and TDS filings if applicable to your turnover.",
        "Important: Always file Form 8 and Form 11 on time, as late fees are ₹100 per day per form.",
      ],
    },
    costs: { totalRange: "₹15,000 – ₹35,000 / yr" },
    weaknesses: [
      "Cannot issue company shares or employee stock options, so outside investors (Angels/VCs) generally do not invest in LLPs.",
      "Pays a flat 31.2% tax rate right from the first rupee of profit, unlike personal tax slabs or the 25.17% company rate.",
      "Requires at least 2 people to start—you cannot open an LLP alone.",
      "Yearly government filings (Form 8 & 11) carry heavy ₹100/day late fees if forgotten.",
    ],
  },
  proprietorship: {
    id: "proprietorship",
    name: "Sole Proprietorship",
    shortName: "Proprietorship",
    tagline: "The simplest, lowest-cost way to start and run a business completely on your own.",
    act: "Simple Local / Udyam MSME / GST Setup",
    defaultAlternative: "llp",
    wizardSlug: "sole-proprietorship",
    highlights: { liability: "Personal Assets Not Separate", identity: "Tied to You Personally" },
    tax: {
      rateSummary:
        "Personal income tax slabs u/s 202 (0% up to ₹4 Lakh, scaling up to 30% above ₹24 Lakh) + 4% cess.",
      details: [
        "Your business profit is simply added to your personal income and taxed at normal individual slab rates (₹0 tax up to ₹4 Lakhs under Tax Year 2026–27).",
        "Small businesses and freelancers can use simple “presumptive taxation” rules so you don’t have to maintain complex accounting books.",
        "Only one single Income Tax Return covers both you and your business.",
      ],
      profitWithdrawal:
        "Because you and the business are legally the same person, you can move money from your business account to your personal account anytime with zero extra tax.",
    },
    compliance: {
      roc: [
        "None! Zero yearly company or Registrar (ROC) filings required.",
        "You only need basic local registrations like Udyam MSME Registration or a local Shop Act license if needed.",
      ],
      incomeTax: [
        "File one yearly Income Tax Return (ITR-3 for regular books, or ITR-4 for simple presumptive filing) by July 31.",
        "Tax Audit is only needed if your yearly sales cross statutory limits (₹1 Cr / ₹10 Cr digital).",
      ],
      other: [
        "GST registration and returns only if your sales cross ₹20 Lakhs (services) / ₹40 Lakhs (goods) or you sell to other states.",
        "Very easy to close down whenever you want.",
      ],
    },
    costs: { totalRange: "₹5,000 – ₹15,000 / yr" },
    weaknesses: [
      "Your personal savings, home, and assets are not legally separate from business debts or legal claims.",
      "You cannot add co-founders, business partners, or outside investors.",
      "Large corporates and banks sometimes prefer dealing with a formally registered LLP or Private Limited Company.",
      "The business is legally tied to you and does not automatically continue if you step away.",
    ],
  },
  partnership: {
    id: "partnership",
    name: "Partnership Firm",
    shortName: "Partnership",
    tagline:
      "An easy, low-paperwork setup for 2 or more trusted partners running a traditional or local business.",
    act: "Indian Partnership Act, 1932",
    defaultAlternative: "llp",
    wizardSlug: "partnership",
    highlights: { liability: "Shared Personal Liability", identity: "Shared Among Partners" },
    tax: {
      rateSummary: "Flat 30% + 4% cess (31.2% effective up to ₹1 Cr profit; 12% surcharge above ₹1 Cr).",
      details: [
        "The firm pays a flat 30% tax + 4% cess on its taxable profit after deducting partner salaries.",
        "Small partnership firms can use simplified presumptive tax filing (a helpful advantage over LLPs).",
        "12% surcharge applies if net taxable income crosses ₹1 Crore.",
      ],
      profitWithdrawal:
        "Partners can take monthly salaries (within tax limits) and up to 12% interest on capital. After the firm pays its tax, the profit share given to partners is 100% tax-free.",
    },
    compliance: {
      roc: [
        "None! Zero yearly Registrar of Companies (ROC) filings or MCA late fees.",
        "You simply sign a Partnership Deed (and optionally register it once with your State Registrar of Firms).",
      ],
      incomeTax: [
        "Yearly Income Tax Return (ITR-5, or ITR-4 if using simple presumptive tax) due by July 31 (non-audit).",
        "Tax Audit applies only if yearly sales cross ₹1 Crore (or ₹10 Crore if 95%+ digital).",
      ],
      other: [
        "GST registration and TDS filings if applicable based on your sales.",
        "If partners join or leave, you simply update the Partnership Deed.",
      ],
    },
    costs: { totalRange: "₹10,000 – ₹25,000 / yr" },
    weaknesses: [
      "All partners share unlimited personal liability—if one partner causes a big loss, every partner’s personal assets can be at risk.",
      "Cannot raise money from outside equity investors or easily onboard foreign partners.",
      "Pays a flat 31.2% tax rate rather than progressive personal tax slabs.",
      "May need to be restructured if a partner leaves or passes away.",
    ],
  },
  trust: {
    id: "trust",
    name: "Charitable / Public Trust",
    shortName: "Trust",
    tagline:
      "Ideal for charities, schools, temples, and philanthropic foundations led by trusted founders.",
    act: "Indian Trusts Act / State Public Trusts Acts",
    defaultAlternative: "society",
    wizardSlug: "trust",
    highlights: { liability: "Limited to Trust Assets", identity: "Managed via Trust Deed" },
    tax: {
      rateSummary:
        "100% Tax-Exempt if registered for charitable purposes & 85% spent on the cause; else AOP slab / Maximum Marginal Rate (MMR).",
      details: [
        "Once registered with the Income Tax Department for charitable status, donations and income spent on your cause (at least 85% per year) are completely tax-free.",
        "With 80G approval, people and companies donating to your Trust get tax deductions.",
        "Without charitable tax registration, income is taxed at normal AOP slab rates or the Maximum Marginal Rate (MMR).",
      ],
      profitWithdrawal:
        "Strictly non-profit: No surplus money can be paid out as profit to founders or trustees—everything must go toward the charitable cause.",
    },
    compliance: {
      roc: [
        "No company (ROC) filings needed.",
        "In some states (like Maharashtra and Gujarat), yearly accounts must be filed with the State Charity Commissioner.",
      ],
      incomeTax: [
        "Yearly Income Tax Return (ITR-7) is mandatory.",
        "CA Audit Report (Form 10B / 10BB) if total income before exemption crosses the basic limit, plus yearly donor statements (Form 10BD/10BE) if 80G approved.",
      ],
      other: [
        "NITI Aayog NGO Darpan and CSR-1 registration if you want corporate CSR funds.",
        "Special government approval (FCRA) is required before accepting donations from abroad.",
      ],
    },
    costs: { totalRange: "₹15,000 – ₹35,000 / yr" },
    weaknesses: [
      "Strictly for non-profit charitable work—you cannot use it to make personal business profits.",
      "Managed by appointed Trustees rather than elected members, so it is less suited for clubs or housing societies.",
      "Requires dedicated charitable tax filings (ITR-7 and Form 10B/10BB audit) to keep tax-exempt status.",
    ],
  },
  society: {
    id: "society",
    name: "Registered Society",
    shortName: "Society",
    tagline:
      "Built for clubs, housing societies (RWAs), community NGOs, and associations run by a group of members.",
    act: "Societies Registration Act, 1860 / State Acts",
    defaultAlternative: "trust",
    wizardSlug: "society",
    highlights: { liability: "Limited to Society Assets", identity: "Member-Run Body" },
    tax: {
      rateSummary:
        "Exempt if registered as charitable; else AOP slab / MMR (Co-operative societies: 10%–30% or 22% u/s 203).",
      details: [
        "Charitable societies with tax registration pay ₹0 tax on income spent toward their social cause (85% spending rule).",
        "Member clubs and housing societies (RWAs) generally don’t pay tax on maintenance fees collected from their own members (though bank interest or outside income is taxable).",
        "Co-operative societies have special slab rates of 10%–30% or an optional 22% flat rate u/s 203.",
      ],
      profitWithdrawal:
        "Strictly non-profit: Surplus funds stay inside the society for member welfare or the social cause—never distributed as personal profits.",
    },
    compliance: {
      roc: [
        "No company (ROC) filings; instead, you file your yearly list of elected committee members and accounts with the State Registrar of Societies.",
        "Hold an Annual General Meeting (AGM) and committee elections as per your Society rules.",
      ],
      incomeTax: [
        "Yearly Income Tax Return (ITR-7 for charitable societies, or ITR-5 for clubs/RWAs).",
        "CA Audit Report (Form 10B / 10BB) if charitable registration applies.",
      ],
      other: [
        "GST applies to housing societies (RWAs) only if monthly maintenance per flat and total yearly collection cross government limits.",
        "CSR-1 for corporate grants and FCRA approval before accepting foreign donations.",
      ],
    },
    costs: { totalRange: "₹15,000 – ₹30,000 / yr" },
    weaknesses: [
      "Needs at least 7 founding members to register—too many if you are just 1 to 3 founders.",
      "Requires holding member elections and sending yearly updates to the State Registrar of Societies.",
      "Cannot be used to run a commercial profit-making business for owners.",
    ],
  },
  huf: {
    id: "huf",
    name: "Hindu Undivided Family (HUF)",
    shortName: "HUF",
    tagline:
      "A special tax-saving family unit for Hindu, Jain, Sikh, and Buddhist families managing shared assets or wealth.",
    act: "Hindu Law & Income-tax Act, 2025",
    defaultAlternative: "partnership",
    wizardSlug: "huf",
    highlights: { liability: "Head of Family Responsible", identity: "Separate Family Tax Unit" },
    tax: {
      rateSummary:
        "Separate PAN with personal slab rates u/s 202 (0% up to ₹4 Lakh, scaling up to 30% above ₹24 Lakh) + 4% cess.",
      details: [
        "Your HUF gets its own separate PAN card and its own ₹4 Lakh tax-free income limit (Tax Year 2026–27), separate from your personal salary or business income.",
        "Great way to legally lower overall family taxes on inherited rent, ancestral property, or joint family investments.",
        "Note: Simply transferring your own personal savings into an HUF can trigger tax clubbing rules—use ancestral funds or valid gifts.",
      ],
      profitWithdrawal:
        "Any money distributed from the HUF’s income to family members is 100% tax-free in their personal hands.",
    },
    compliance: {
      roc: [
        "None! Zero company (ROC) or Registrar yearly filings.",
        "Set up simply with an HUF Deed, a separate HUF PAN card, and an HUF bank account.",
      ],
      incomeTax: [
        "File one simple yearly Income Tax Return (ITR-2 for rent/investments, or ITR-3/4 if running a family business) by July 31.",
        "No audit needed unless the HUF runs a large business crossing audit thresholds.",
      ],
      other: [
        "Keep clear records of inherited property or gift deeds so tax authorities recognize the HUF’s separate income.",
        "GST applies only if the HUF runs a commercial business crossing GST limits.",
      ],
    },
    costs: { totalRange: "₹5,000 – ₹12,000 / yr" },
    weaknesses: [
      "Only available to Hindu, Jain, Sikh, and Buddhist families—friends or outside business partners cannot join.",
      "Every family member (including children by birth) gets an equal share in HUF assets, which can make dividing property later complicated.",
      "Not meant for raising investor funding or scaling a modern commercial startup.",
    ],
  },
};

/* -------------------------------------------------------------------------- */
/* 2. Questions & weighted scoring matrix                                     */
/* -------------------------------------------------------------------------- */

type Scores = Partial<Record<EntityId, number>>;
type QOption = { value: string; label: string; helper: string; scores: Scores };
type Question = { id: string; title: string; tip: string; options: QOption[] };

const QUESTIONS: Question[] = [
  {
    id: "q1",
    title: "What best describes what you are setting up?",
    tip: "The law has separate structures for businesses, charities, member bodies and family wealth. This first answer narrows the options.",
    options: [
      {
        value: "earn_profit",
        label: "A business that earns a profit",
        helper: "A startup, shop, service firm or freelance practice selling products or services",
        scores: { pvt_ltd: 16, llp: 16, proprietorship: 18, partnership: 16, trust: -40, society: -40, huf: -30 },
      },
      {
        value: "charity_cause",
        label: "A charity or social cause",
        helper: "A school, temple, NGO or similar non-profit, where all income goes back into the cause",
        scores: { trust: 50, society: 24, pvt_ltd: -40, llp: -40, proprietorship: -40, partnership: -40, huf: -35 },
      },
      {
        value: "club_housing_group",
        label: "A club, association or housing society",
        helper: "Members coming together for a shared, non-commercial purpose",
        scores: { society: 54, trust: 16, pvt_ltd: -40, llp: -40, proprietorship: -40, partnership: -40, huf: -35 },
      },
      {
        value: "joint_family_wealth",
        label: "A vehicle for joint family property or wealth",
        helper: "Ancestral or family assets and income of a Hindu, Jain, Sikh or Buddhist family",
        scores: { huf: 58, partnership: 8, trust: 6, proprietorship: -10, llp: -18, pvt_ltd: -28, society: -35 },
      },
    ],
  },
  {
    id: "q2",
    title: "Who will own and run it?",
    tip: "Some structures can be owned by one person. Others need at least two partners or members.",
    options: [
      {
        value: "just_me",
        label: "Only me",
        helper: "I will be the sole owner and decision-maker",
        scores: { proprietorship: 44, pvt_ltd: 0, llp: -34, partnership: -34, society: -40, trust: -14, huf: -20 },
      },
      {
        value: "two_plus",
        label: "Me and one or more partners",
        helper: "Co-founders, friends or family members coming in as partners",
        scores: { llp: 22, partnership: 22, pvt_ltd: 18, trust: 14, proprietorship: -34, society: 4, huf: -8 },
      },
      {
        value: "joint_family",
        label: "Members of my joint family",
        helper: "Parents, children, siblings and other members of the joint family",
        scores: { huf: 44, partnership: 8, trust: 6, proprietorship: -12, llp: -10, pvt_ltd: -16, society: -24 },
      },
      {
        value: "larger_group",
        label: "A larger group (7 or more members)",
        helper: "Community members, trustees or members of an association",
        scores: { society: 38, trust: 12, pvt_ltd: 6, llp: 4, partnership: -10, proprietorship: -36, huf: -20 },
      },
    ],
  },
  {
    id: "q3",
    title: "How will you fund it?",
    tip: "Investors who take equity generally expect a company, because only a company can issue shares to them.",
    options: [
      {
        value: "outside_investors",
        label: "Equity from outside investors",
        helper: "Angel or VC funding, with shares issued to investors and, over time, to employees",
        scores: { pvt_ltd: 42, llp: -22, partnership: -26, proprietorship: -28, trust: -24, society: -24, huf: -30 },
      },
      {
        value: "savings_and_loans",
        label: "My own savings, with bank loans if needed",
        helper: "Bootstrapped. I may borrow later but will not bring in equity investors",
        scores: { llp: 20, partnership: 16, proprietorship: 14, pvt_ltd: 8, huf: 6, trust: -8, society: -8 },
      },
      {
        value: "small_savings",
        label: "Capital pooled by the founders",
        helper: "Each partner contributes their own money, with no outside investors",
        scores: { proprietorship: 24, partnership: 18, llp: 8, huf: 8, pvt_ltd: -14, trust: -4, society: -6 },
      },
      {
        value: "donations_grants",
        label: "Donations, grants or membership fees",
        helper: "Funded by public or private donations, government grants or member subscriptions",
        scores: { trust: 30, society: 28, pvt_ltd: -22, llp: -24, proprietorship: -26, partnership: -26, huf: -18 },
      },
    ],
  },
  {
    id: "q4",
    title: "Do you plan to issue ESOPs or CCPS, or apply for DPIIT Startup India recognition?",
    tip: "Only a company can issue ESOPs (employee stock options) and CCPS (compulsorily convertible preference shares, the usual instrument for angel and VC funding). Private limited companies, LLPs and registered partnership firms can all get DPIIT recognition. The three-year startup tax holiday, however, is available only to companies and LLPs.",
    options: [
      {
        value: "esop_ccps",
        label: "Yes, ESOPs for the team and/or CCPS for investors",
        helper: "A funded startup that is likely to apply for DPIIT recognition as well",
        scores: { pvt_ltd: 44, llp: -20, partnership: -24, proprietorship: -30, trust: -24, society: -24, huf: -28 },
      },
      {
        value: "dpiit_only",
        label: "Only DPIIT recognition, with no ESOPs or investor shares",
        helper: "Startup benefits (tax holiday, lighter compliance, easier access to government tenders) while the founders keep full ownership",
        scores: { llp: 26, pvt_ltd: 18, partnership: 6, proprietorship: -24, trust: -18, society: -18, huf: -20 },
      },
      {
        value: "none_apply",
        label: "No, none of these apply",
        helper: "A conventional business with no plans for startup funding or recognition",
        scores: { proprietorship: 18, partnership: 18, llp: 10, huf: 4, pvt_ltd: -10, trust: 0, society: 0 },
      },
      {
        value: "not_applicable_social_family",
        label: "Not applicable",
        helper: "This is a charity, club or family set-up",
        scores: { trust: 16, society: 16, huf: 16, pvt_ltd: -16, llp: -14, partnership: -10, proprietorship: -10 },
      },
    ],
  },
  {
    id: "q5",
    title: "How will profits be used, and what happens if an owner exits?",
    tip: "Each structure treats retained profit and ownership changes differently. A company is taxed at a lower rate on profit it keeps. Partners receive their profit share tax-free in their own hands. A proprietorship ends when the proprietor stops.",
    options: [
      {
        value: "retain_sell_shares",
        label: "Reinvest profits to grow, and exit by selling shares later",
        helper: "The usual startup path, where founders and investors cash out by selling their stake",
        scores: { pvt_ltd: 34, llp: 4, partnership: -14, proprietorship: -20, trust: -16, society: -16, huf: -16 },
      },
      {
        value: "distribute_partner_buyout",
        label: "Distribute profits among the partners regularly",
        helper: "If a partner leaves, the others buy out their share and the business carries on",
        scores: { llp: 30, partnership: 22, pvt_ltd: -4, proprietorship: -16, trust: -14, society: -14, huf: -4 },
      },
      {
        value: "withdraw_close",
        label: "Take the profits myself",
        helper: "The business depends on me and closes if I stop",
        scores: { proprietorship: 32, partnership: 6, huf: 4, llp: -12, pvt_ltd: -20, trust: -14, society: -14 },
      },
      {
        value: "surplus_cause_family",
        label: "No private profit. Any surplus stays with the cause or family",
        helper: "A charity, club or family set-up that continues under its trustees, members or family",
        scores: { trust: 26, society: 26, huf: 28, pvt_ltd: -20, llp: -18, partnership: -12, proprietorship: -16 },
      },
    ],
  },
];

const ENTITY_ORDER_ALL7: EntityId[] = [
  "proprietorship",
  "huf",
  "pvt_ltd",
  "llp",
  "partnership",
  "trust",
  "society",
];

/* -------------------------------------------------------------------------- */
/* 3. "Why not the alternative?" plain-English explanations                   */
/* -------------------------------------------------------------------------- */

const CURATED_WHYNOT: Record<string, string[]> = {
  llp_vs_pvt_ltd: [
    "Less Paperwork & No Mandatory Audit Early On: A Private Limited Company needs a CA audit, 4 board meetings, and multiple government filings every year—even with zero sales. An LLP skips the audit until yearly sales cross ₹40 Lakhs.",
    "No Double Tax on Profits: In a Private Limited Company, taking out profits as dividends means paying tax twice. In an LLP, your share of profits is completely tax-free in your hands.",
    "Much Lower Yearly Cost: Maintaining a Private Limited Company costs around ₹35,000 – ₹75,000+/yr, whereas an LLP typically costs ₹15,000 – ₹35,000/yr.",
    "No Need for Company Shares Right Now: Unless you plan to raise Angel/VC funding soon, you don’t need the extra rules of a Private Limited Company.",
  ],
  pvt_ltd_vs_llp: [
    "Investors Prefer Private Limited: An LLP cannot issue shares or employee stock options, so outside investors almost always ask for a Private Limited Company.",
    "Lower Tax Rate When Reinvesting Profits: A Private Limited Company pays ~25.17% effective tax (u/s 200), while an LLP pays a flat 31.2%—helping you keep more money to grow.",
    "Stronger Brand Trust Globally: Foreign investors, global co-founders, and large corporate buyers strongly prefer the “Pvt Ltd” structure.",
    "Saves Future Conversion Hassle: Starting as an LLP and converting to a Private Limited Company later takes extra legal work and cost.",
  ],
  proprietorship_vs_llp: [
    "Needs at Least 2 People: You cannot start an LLP alone—it requires at least 2 partners.",
    "Pay Less Tax on Smaller Profits: An LLP pays a flat 31.2% tax from the very first rupee, while a Sole Proprietorship gets ₹0 tax up to ₹4 Lakhs under personal tax slabs.",
    "Zero Yearly Government (ROC) Filings: LLPs must file annual forms with ₹100/day late fees if missed; a Sole Proprietorship has zero ROC filings.",
    "Lowest Yearly Maintenance: Expect ₹5,000 – ₹15,000/yr for a Proprietorship vs. ₹15,000 – ₹35,000/yr for an LLP.",
  ],
  proprietorship_vs_pvt_ltd: [
    "Avoid Heavy Yearly Paperwork: A Private Limited Company requires a mandatory CA audit, board meetings, and multiple yearly filings that a solo small business doesn’t need.",
    "Save ₹30,000+ Every Year: A Private Limited Company costs ₹35,000 – ₹75,000+/yr to maintain vs. just ₹5,000 – ₹15,000/yr for a Sole Proprietorship.",
    "Simpler Personal Tax Slabs: As a solo owner, you keep your ₹4 Lakh tax-free slab and easy presumptive tax filing.",
    "Easy to Start, Easy to Close: You can wind up a Sole Proprietorship anytime without formal legal closure steps.",
  ],
  partnership_vs_llp: [
    "Zero Yearly Government (ROC) Filings: A Partnership Firm avoids annual MCA filings (Form 8 & Form 11) and their steep ₹100/day late fees.",
    "Simpler Tax Filing Option: Small Partnership Firms can use simplified presumptive taxation, which LLPs are not allowed to use.",
    "Lower Yearly Cost: Annual upkeep stays around ₹10,000 – ₹25,000/yr compared to ₹15,000 – ₹35,000/yr for an LLP.",
    "Faster to Update: Changing profit shares or partner roles only takes a simple updated Partnership Deed.",
  ],
  trust_vs_society: [
    "No Need for 7 Founding Members: A Society requires at least 7 people to start, whereas a Trust can be started by just 1 founder and 2 trustees.",
    "Steady Founder Leadership: Societies require periodic member elections, while a Trust lets your chosen trustees guide the cause steadily.",
    "Simpler Yearly Updates: Societies must file yearly committee lists and meeting records with the State Registrar of Societies.",
    "Built for Schools, Temples & Foundations: Trusts are the gold standard for dedicated charitable institutions and endowments.",
  ],
  society_vs_trust: [
    "Made for Groups & Elected Committees: Societies are designed for 7+ members who vote for a Managing Committee—ideal for clubs, RWAs, and community NGOs.",
    "Easy to Add or Rotate Members: Bringing in new members or changing committee leaders is straightforward under Society rules.",
    "Clear Transparency for Communities: Yearly member meetings and elected leaders build strong trust among residents and donors.",
    "Natural Fit for Clubs & Housing Societies: Member contributions fit cleanly under club/RWA tax rules.",
  ],
  huf_vs_partnership: [
    "Pay Less Tax With Personal Slabs: A Partnership Firm pays a flat 31.2% tax from ₹1, while an HUF gets its own separate ₹4 Lakh tax-free slab (Tax Year 2026–27).",
    "Tax-Free Family Income Sharing: Money shared from the HUF to family members is 100% tax-free in their personal returns.",
    "Built Specifically for Ancestral Wealth: Keeps inherited property, rent, and joint family investments neatly separated from personal finances.",
    "Even Lower Yearly Cost: Maintaining an HUF typically costs just ₹5,000 – ₹12,000/yr vs. ₹10,000 – ₹25,000/yr for a Partnership Firm.",
  ],
};

function getWhyNotReasons(recommendedId: EntityId, comparedId: EntityId): string[] {
  const pairKey = `${recommendedId}_vs_${comparedId}`;
  if (CURATED_WHYNOT[pairKey]) return CURATED_WHYNOT[pairKey];
  const rec = ENTITIES[recommendedId];
  const cmp = ENTITIES[comparedId];
  const reasons = cmp.weaknesses.slice(0, 3).slice();
  reasons.push(
    `Better Overall Match for You: Based on your answers, ${rec.name} (${rec.costs.totalRange}) fits your goals, team size, and budget much better than ${cmp.name} (${cmp.costs.totalRange}).`,
  );
  return reasons;
}

/* Bold-lead rendering: text up to the first colon is emphasised. */
function LeadBullet({ text }: { text: string }) {
  const idx = text.indexOf(":");
  if (idx === -1) return <span className="leading-relaxed">{text}</span>;
  return (
    <span className="leading-relaxed">
      <strong className="font-semibold text-foreground">{text.slice(0, idx + 1)}</strong>
      {text.slice(idx + 1)}
    </span>
  );
}

/* -------------------------------------------------------------------------- */
/* 4. "Why this fits your business" bullets                                   */
/* -------------------------------------------------------------------------- */

function buildFitBullets(recId: EntityId, a: Record<string, string>): string[] {
  if (recId === "pvt_ltd") {
    const bullets = [
      "Ready for Outside Investors & Big Growth: Easily issue ownership shares to Angel/VC investors or reward key employees with stock options.",
      "Personal Assets Stay Strictly Protected: Your home and personal savings stay legally separate from business debts or lawsuits.",
      "Lower Corporate Tax (~25.17%): Keep more profit inside the company to reinvest and grow faster (India Tax Year 2026–27).",
    ];
    if (a.q2 === "just_me") {
      bullets.push(
        "Starting Solo? A standard Private Limited Company needs 2 people—you can either add a family member as a small shareholder or start as a One Person Company (OPC).",
      );
    } else if (a.q4 === "esop_ccps") {
      bullets.push(
        "ESOPs, CCPS & DPIIT Ready: Only a company can issue ESOPs and CCPS, and a DPIIT-recognised Pvt Ltd can claim the 3-year startup tax holiday.",
      );
    } else if (a.q5 === "retain_sell_shares") {
      bullets.push(
        "Clean Exit by Selling Shares: Owners and investors can exit through a share sale, acquisition, or IPO while the company carries on.",
      );
    }
    return bullets;
  }
  if (recId === "llp") {
    return [
      "Personal Asset Protection Without Heavy Rules: Keeps your personal savings safe from business risks without requiring formal board meetings.",
      "No Mandatory CA Audit Early On: You skip statutory audits until your yearly sales cross ₹40 Lakhs or partner investment crosses ₹25 Lakhs.",
      "No Double Tax on Partner Profits: Partners can draw salaries, and leftover profits shared among partners are 100% tax-free in your hands.",
      "Flexible Partner Control: Run the business together with simple, mutual decision-making and moderate yearly upkeep (₹15,000 – ₹35,000/yr).",
    ];
  }
  if (recId === "proprietorship") {
    return [
      "Super Simple & Lowest Yearly Cost: Zero yearly company (ROC) filings—keep your annual compliance affordable at ₹5,000 – ₹15,000/yr.",
      "Tax-Friendly for Smaller Incomes: Enjoy ₹0 tax up to ₹4 Lakhs under personal tax slabs (Tax Year 2026–27) plus easy presumptive tax filing.",
      "100% Quick, Solo Control: Make every decision yourself and withdraw your business earnings anytime with zero extra distribution tax.",
    ];
  }
  if (recId === "partnership") {
    return [
      "Easy Multi-Partner Setup With Zero ROC Paperwork: Start quickly with a simple Partnership Deed and avoid yearly corporate filings or MCA late fees.",
      "Simpler Tax Option for Small Firms: Eligible for easy presumptive taxation (unlike an LLP), keeping bookkeeping light.",
      "Tax-Free Profit Share for Partners: Partner salaries are deductible for the firm, and your share of profits is completely tax-free in your personal return.",
    ];
  }
  if (recId === "trust") {
    return [
      "Tax-Free Income for Your Cause: Once registered as a charity, donations and funds spent on your social work (85% rule) are 100% tax-exempt, and donors get 80G tax benefits.",
      "Steady Leadership by Trustees: Guided smoothly by your chosen founders/trustees under a Trust Deed without recurring election hassles.",
      "Ideal for Charities & Institutions: The most widely used structure in India for schools, temples, hospitals, and philanthropic foundations.",
    ];
  }
  if (recId === "society") {
    return [
      "Built for Member Groups & Committees: Purpose-made for 7+ members who elect a Managing Committee to run a club, RWA, or community NGO.",
      "Tax Benefits for Social & Member Bodies: Eligible for charitable tax exemption (if registered) or tax relief on member maintenance fees for clubs and housing societies.",
      "Transparent & Democratic: Clear rules and yearly member meetings build strong trust with residents, members, and grant providers.",
    ];
  }
  return [
    "Extra ₹4 Lakh Tax-Free Limit for Your Family: Your HUF gets its own separate PAN card and personal tax slabs (Tax Year 2026–27) to legally lower total family taxes.",
    "Tax-Free Distributions to Family Members: Income shared from the HUF to family members is 100% tax-free in their personal hands.",
    "Minimal Paperwork & Low Cost: Zero company (ROC) filings and very low yearly maintenance (₹5,000 – ₹12,000/yr) while keeping ancestral assets organized.",
  ];
}

/* -------------------------------------------------------------------------- */
/* 5. India tax engine (TY 2026-27, Income-tax Act 2025)                      */
/* -------------------------------------------------------------------------- */

const inrFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});
function formatINR(amount: number): string {
  return inrFormatter.format(Math.round(amount || 0));
}

function computeNewRegimeSlabTax(income: number): number {
  let tax = 0;
  if (income > 400000) tax += Math.min(income - 400000, 400000) * 0.05;
  if (income > 800000) tax += Math.min(income - 800000, 400000) * 0.1;
  if (income > 1200000) tax += Math.min(income - 1200000, 400000) * 0.15;
  if (income > 1600000) tax += Math.min(income - 1600000, 400000) * 0.2;
  if (income > 2000000) tax += Math.min(income - 2000000, 400000) * 0.25;
  if (income > 2400000) tax += (income - 2400000) * 0.3;
  return tax;
}

function computeSlabSurchargeWithRelief(
  income: number,
  baseTax: number,
  taxAtThresholdFn: (t: number) => number,
): number {
  if (income <= 5000000) return 0;
  let rate = 0;
  let threshold = 0;
  let prevSurchargeRate = 0;
  if (income <= 10000000) {
    rate = 0.1;
    threshold = 5000000;
    prevSurchargeRate = 0;
  } else if (income <= 20000000) {
    rate = 0.15;
    threshold = 10000000;
    prevSurchargeRate = 0.1;
  } else {
    rate = 0.25;
    threshold = 20000000;
    prevSurchargeRate = 0.15;
  }
  const normalTaxPlusSurcharge = baseTax * (1 + rate);
  const taxAtThreshold = taxAtThresholdFn(threshold) * (1 + prevSurchargeRate);
  const maxAllowed = taxAtThreshold + (income - threshold);
  const finalTaxPlusSurcharge = Math.min(normalTaxPlusSurcharge, maxAllowed);
  return Math.max(0, finalTaxPlusSurcharge - baseTax);
}

type TaxResult = {
  entityId: EntityId;
  income: number;
  baseTax: number;
  surcharge: number;
  cess: number;
  totalTax: number;
  effectiveRate: number;
  postTaxProfit: number;
  regimeLabel: string;
  laymanNote: string;
  isExempt: boolean;
};

function calculateEntityTax(entityId: EntityId, profit: number, isCharityExempt: boolean): TaxResult {
  const income = Math.max(0, Number(profit) || 0);
  let baseTax = 0;
  let surcharge = 0;
  let cess = 0;
  let regimeLabel = "";
  let laymanNote = "";
  let isExempt = false;

  if (entityId === "proprietorship") {
    regimeLabel = "New Regime u/s 202 (Individual)";
    const rawTax = computeNewRegimeSlabTax(income);
    if (income <= 1200000) {
      baseTax = 0;
    } else {
      const excessOver12L = income - 1200000;
      baseTax = Math.min(rawTax, excessOver12L);
    }
    surcharge = computeSlabSurchargeWithRelief(income, baseTax, computeNewRegimeSlabTax);
    cess = (baseTax + surcharge) * 0.04;
    laymanNote =
      income <= 1200000
        ? "₹0 tax thanks to Rebate u/s 156 for individuals earning up to ₹12 Lakh!"
        : "You can withdraw all business profit personally with zero extra dividend tax.";
  } else if (entityId === "huf") {
    regimeLabel = "New Regime u/s 202 (Separate HUF PAN)";
    baseTax = computeNewRegimeSlabTax(income);
    surcharge = computeSlabSurchargeWithRelief(income, baseTax, computeNewRegimeSlabTax);
    cess = (baseTax + surcharge) * 0.04;
    laymanNote =
      "Gets its own ₹4L tax-free slab, but does NOT get the ₹12L individual rebate. Distributions to family members are tax-free.";
  } else if (entityId === "pvt_ltd") {
    regimeLabel = "Concessional Rate u/s 200 (22% + 10% SC + 4% Cess)";
    baseTax = income * 0.22;
    surcharge = baseTax * 0.1;
    cess = (baseTax + surcharge) * 0.04;
    laymanNote =
      "Effective 25.17% rate (no MAT). Director salary is tax-deductible, but dividends paid out are taxed again in your personal return.";
  } else if (entityId === "llp" || entityId === "partnership") {
    regimeLabel = "Flat 30% + 12% Surcharge (>₹1 Cr) + 4% Cess";
    baseTax = income * 0.3;
    if (income > 10000000) {
      const normalTotal = baseTax * 1.12;
      const taxAt1Cr = 10000000 * 0.3;
      const maxAllowed = taxAt1Cr + (income - 10000000);
      surcharge = Math.max(0, Math.min(normalTotal, maxAllowed) - baseTax);
    }
    cess = (baseTax + surcharge) * 0.04;
    laymanNote =
      "Once the firm pays its tax, the profit share distributed to partners is 100% tax-free in your hands. Partner salary is deductible.";
  } else if (entityId === "trust") {
    if (isCharityExempt) {
      regimeLabel = "Registered Charitable Trust (85% Applied)";
      isExempt = true;
      laymanNote =
        "100% tax-exempt when registered for charitable purposes and at least 85% of income is applied toward the cause.";
    } else {
      regimeLabel = "Non-Exempt / Private Discretionary (MMR 30%+)";
      baseTax = income * 0.3;
      surcharge = computeSlabSurchargeWithRelief(income, baseTax, (t) => t * 0.3);
      cess = (baseTax + surcharge) * 0.04;
      laymanNote =
        "Without charitable registration, discretionary trusts are taxed at Maximum Marginal Rate (30% + applicable surcharge + 4% cess).";
    }
  } else if (entityId === "society") {
    if (isCharityExempt) {
      regimeLabel = "Registered Charitable Society (85% Applied)";
      isExempt = true;
      laymanNote =
        "100% tax-exempt when registered for charitable purposes and at least 85% of income is spent on the social cause.";
    } else {
      regimeLabel = "Non-Exempt Society (AOP Slab Rates u/s 202)";
      baseTax = computeNewRegimeSlabTax(income);
      surcharge = computeSlabSurchargeWithRelief(income, baseTax, computeNewRegimeSlabTax);
      cess = (baseTax + surcharge) * 0.04;
      laymanNote =
        "Non-exempt societies pay AOP slab rates (no ₹12L rebate). Member-only fees in clubs/RWAs are generally exempt under mutuality.";
    }
  }

  const totalTax = baseTax + surcharge + cess;
  const effectiveRate = income > 0 ? (totalTax / income) * 100 : 0;
  const postTaxProfit = Math.max(0, income - totalTax);
  return { entityId, income, baseTax, surcharge, cess, totalTax, effectiveRate, postTaxProfit, regimeLabel, laymanNote, isExempt };
}

function getTaxInsightLine(resA: TaxResult, resB: TaxResult, profit: number): string {
  const pair = [resA.entityId, resB.entityId];
  if (resA.isExempt || resB.isExempt) {
    const exemptName = resA.isExempt ? ENTITIES[resA.entityId].shortName : ENTITIES[resB.entityId].shortName;
    return `Registered charitable ${exemptName}s pay ₹0 income tax if 85% of funds go to the cause—though profits cannot be withdrawn personally.`;
  }
  if (pair.includes("proprietorship") && profit <= 1200000) {
    return `At ${formatINR(profit)}, Sole Proprietorship enjoys the ₹12 Lakh individual rebate u/s 156—making income tax ₹0!`;
  }
  if (pair.includes("pvt_ltd") && (pair.includes("llp") || pair.includes("partnership"))) {
    const otherRate = resA.entityId === "pvt_ltd" ? resB.effectiveRate : resA.effectiveRate;
    return `Private Limited pays 25.17% on retained profits vs. ${otherRate.toFixed(1)}% for LLP/Partnership—but LLP profits are tax-free when distributed to partners.`;
  }
  if (pair.includes("huf") && pair.includes("proprietorship") && profit <= 1200000) {
    return `Unlike an Individual Proprietorship, an HUF does not get the ₹12 Lakh rebate—though it still gives your family an extra separate ₹4L tax-free slab.`;
  }
  if (profit > 10000000 && (pair.includes("llp") || pair.includes("partnership"))) {
    return `Above ₹1 Crore profit, LLPs and Partnerships trigger a 12% surcharge (34.94% effective rate), widening the tax edge for a Private Limited Company.`;
  }
  return `Comparing pure entity-level tax at ${formatINR(profit)}/year—remember to also factor in personal asset safety and yearly compliance costs.`;
}

function computeMatchPercentage(score: number): number {
  const clamped = Math.max(25, Math.min(160, score));
  const pct = Math.round(72 + ((clamped - 25) / 135) * 26);
  return Math.min(98, Math.max(70, pct));
}

/* -------------------------------------------------------------------------- */
/* 6. Motion primitives (scoped to this page)                                 */
/* -------------------------------------------------------------------------- */

/**
 * One <style> block for the finder's animations, kept out of the shared global
 * stylesheet. All keyframes are `sf-` prefixed so they can't collide.
 */
function FinderStyles() {
  return (
    <style>{`
      @keyframes sfRise { from { opacity: 0; transform: translateY(18px); } to { opacity: 1; transform: none; } }
      @keyframes sfFade { from { opacity: 0; } to { opacity: 1; } }
      @keyframes sfPop { 0% { opacity: 0; transform: scale(.82); } 60% { transform: scale(1.04); } 100% { opacity: 1; transform: scale(1); } }
      @keyframes sfFloat { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,-14px,0); } }
      @keyframes sfFloat2 { 0%,100% { transform: translate3d(0,0,0); } 50% { transform: translate3d(0,16px,0); } }
      @keyframes sfSheen { to { transform: translateX(240%); } }
      .sf-rise { animation: sfRise .6s cubic-bezier(.16,1,.3,1) both; }
      .sf-fade { animation: sfFade .5s ease both; }
      .sf-pop { animation: sfPop .5s cubic-bezier(.16,1.4,.3,1) both; }
      .sf-orb { animation: sfFloat 11s ease-in-out infinite; }
      .sf-orb-2 { animation: sfFloat2 13s ease-in-out infinite; }
      .sf-cta-sheen { position: relative; overflow: hidden; }
      .sf-cta-sheen::after {
        content: ""; position: absolute; top: 0; left: 0; height: 100%; width: 40%;
        background: linear-gradient(100deg, transparent, rgba(255,255,255,.35), transparent);
        transform: translateX(-160%);
      }
      .sf-cta-sheen:hover::after { animation: sfSheen 1.1s ease; }
      @media (prefers-reduced-motion: reduce) {
        .sf-rise, .sf-fade, .sf-pop { animation: none !important; }
        .sf-orb, .sf-orb-2 { animation: none !important; }
      }
    `}</style>
  );
}

/** True after the first paint — flips bar widths / rings from 0 to target. */
function useMounted(): boolean {
  const [m, setM] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setM(true));
    return () => cancelAnimationFrame(id);
  }, []);
  return m;
}

/** Eases a number up to `value` once, on mount. */
function useCountUp(value: number, duration = 900): number {
  const [n, setN] = useState(0);
  const startedAt = useRef<number | null>(null);
  useEffect(() => {
    let raf = 0;
    const tick = (t: number) => {
      if (startedAt.current === null) startedAt.current = t;
      const p = Math.min(1, (t - startedAt.current) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setN(value * eased);
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
    // Count up once per mount for the given value.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return n;
}

/** Circular progress ring for the match score — strokes in on mount. */
function MatchRing({ pct }: { pct: number }) {
  const mounted = useMounted();
  const shown = useCountUp(pct, 1100);
  const clamped = Math.max(0, Math.min(100, pct));
  const R = 32;
  const C = 2 * Math.PI * R;
  const target = C * (1 - clamped / 100);
  return (
    <div className="relative size-24 shrink-0 sf-pop">
      <svg viewBox="0 0 72 72" className="size-full -rotate-90" aria-hidden>
        <circle cx="36" cy="36" r={R} fill="none" stroke="currentColor" className="text-white/20" strokeWidth="6" />
        <circle
          cx="36"
          cy="36"
          r={R}
          fill="none"
          stroke="currentColor"
          className="text-white"
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={C}
          strokeDashoffset={mounted ? target : C}
          style={{ transition: "stroke-dashoffset 1.2s cubic-bezier(.16,1,.3,1)" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-white leading-none">
        <span className="text-[22px] font-bold tabular-nums">{Math.round(shown)}%</span>
        <span className="text-[9px] font-semibold uppercase tracking-[0.15em] text-white/80 mt-1">Match</span>
      </div>
    </div>
  );
}

/** A horizontal bar whose fill grows from 0 to `pct`% once mounted. */
function AnimatedBar({ pct, className, delay = 0 }: { pct: number; className: string; delay?: number }) {
  const mounted = useMounted();
  return (
    <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
      <div
        className={`h-full rounded-full ${className}`}
        style={{
          width: mounted ? `${pct}%` : "0%",
          transition: `width .9s cubic-bezier(.16,1,.3,1) ${delay}ms`,
        }}
      />
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* 7. Component                                                               */
/* -------------------------------------------------------------------------- */

const PROFIT_PRESETS = [500000, 1200000, 2500000, 5000000, 10000000, 20000000];

export function StructureFinder() {
  const [phase, setPhase] = useState<"questionnaire" | "results">("questionnaire");
  const [currentQ, setCurrentQ] = useState(0);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [showValidation, setShowValidation] = useState(false);

  const [recommendedId, setRecommendedId] = useState<EntityId>("llp");
  const [comparedId, setComparedId] = useState<EntityId>("pvt_ltd");
  const [ranked, setRanked] = useState<{ id: EntityId; score: number }[]>([]);

  const [detailsOpen, setDetailsOpen] = useState(false);
  const [detailTab, setDetailTab] = useState<"tax" | "compliance">("tax");

  const [profit, setProfit] = useState(1500000);
  const [taxTab, setTaxTab] = useState<"h2h" | "all7">("h2h");
  const [charityExempt, setCharityExempt] = useState(true);

  const total = QUESTIONS.length;

  function selectOption(qid: string, value: string) {
    setAnswers((prev) => ({ ...prev, [qid]: value }));
    setShowValidation(false);
  }

  function next() {
    const q = QUESTIONS[currentQ];
    if (!answers[q.id]) {
      setShowValidation(true);
      return;
    }
    if (currentQ < total - 1) {
      setCurrentQ((i) => i + 1);
      setShowValidation(false);
    } else {
      const unansweredIdx = QUESTIONS.findIndex((item) => !answers[item.id]);
      if (unansweredIdx !== -1) {
        setCurrentQ(unansweredIdx);
        setShowValidation(true);
        return;
      }
      evaluate();
    }
  }

  function evaluate() {
    const scores: Record<EntityId, number> = {
      pvt_ltd: 0,
      llp: 0,
      proprietorship: 0,
      partnership: 0,
      society: 0,
      trust: 0,
      huf: 0,
    };
    QUESTIONS.forEach((q) => {
      const opt = q.options.find((o) => o.value === answers[q.id]);
      if (opt) {
        (Object.keys(scores) as EntityId[]).forEach((key) => {
          scores[key] += opt.scores[key] || 0;
        });
      }
    });
    const rankedScores = (Object.entries(scores) as [EntityId, number][])
      .map(([id, score]) => ({ id, score }))
      .sort((a, b) => b.score - a.score);
    const recId = rankedScores[0].id;
    setRanked(rankedScores);
    setRecommendedId(recId);
    setComparedId(ENTITIES[recId].defaultAlternative);

    const q3Defaults: Record<string, number> = {
      outside_investors: 2500000,
      savings_and_loans: 1500000,
      small_savings: 1000000,
      donations_grants: 1200000,
    };
    setProfit(q3Defaults[answers.q3] || 1500000);
    setTaxTab("h2h");
    setDetailsOpen(false);
    setDetailTab("tax");
    setPhase("results");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function reset() {
    setAnswers({});
    setCurrentQ(0);
    setPhase("questionnaire");
    setShowValidation(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (phase === "questionnaire") {
    return (
      <>
        <FinderStyles />
        <QuestionnaireView
          currentQ={currentQ}
          answers={answers}
          showValidation={showValidation}
          onSelect={selectOption}
          onJump={(i) => {
            setCurrentQ(i);
            setShowValidation(false);
          }}
          onPrev={() => setCurrentQ((i) => Math.max(0, i - 1))}
          onNext={next}
        />
      </>
    );
  }

  return (
    <>
      <FinderStyles />
      <ResultsView
      recommendedId={recommendedId}
      comparedId={comparedId}
      ranked={ranked}
      answers={answers}
      detailsOpen={detailsOpen}
      detailTab={detailTab}
      onToggleDetails={() => setDetailsOpen((v) => !v)}
      onDetailTab={setDetailTab}
      onCompare={setComparedId}
      profit={profit}
      onProfit={setProfit}
      taxTab={taxTab}
      onTaxTab={setTaxTab}
      charityExempt={charityExempt}
      onCharityExempt={setCharityExempt}
      onEdit={() => {
        setPhase("questionnaire");
        window.scrollTo({ top: 0, behavior: "smooth" });
      }}
        onReset={reset}
      />
    </>
  );
}

/* -------------------------------------------------------------------------- */
/* Questionnaire                                                              */
/* -------------------------------------------------------------------------- */

function QuestionnaireView({
  currentQ,
  answers,
  showValidation,
  onSelect,
  onJump,
  onPrev,
  onNext,
}: {
  currentQ: number;
  answers: Record<string, string>;
  showValidation: boolean;
  onSelect: (qid: string, value: string) => void;
  onJump: (i: number) => void;
  onPrev: () => void;
  onNext: () => void;
}) {
  const q = QUESTIONS[currentQ];
  const total = QUESTIONS.length;
  const stepNum = currentQ + 1;
  const pct = Math.round((stepNum / total) * 100);
  const selected = answers[q.id] || null;

  const stepLabels = ["Your goal", "Owners & team", "How you'll fund it", "Startup plans", "Profit & exit"];
  return (
    <div className="relative">
      {/* Slim top progress bar — the only full-width element, so the page reads
          as one focused task rather than a marketing hero. */}
      <div className="sticky top-0 z-20 h-1 w-full bg-muted/70">
        <div className="h-full gradient-brand transition-all duration-500" style={{ width: `${pct}%` }} />
      </div>

      <div className="relative mx-auto max-w-6xl px-5 md:px-8 py-8 md:py-12">
        <div className="grid gap-8 lg:grid-cols-[300px_1fr] lg:gap-14">
          {/* Journey rail — sticky on desktop, shows where you are and where you're going */}
          <aside className="lg:sticky lg:top-10 lg:self-start">
            <div className="label-eyebrow text-primary mb-3">Entity Finder</div>
            <h1 className="text-2xl md:text-[28px] font-display font-semibold tracking-tight leading-[1.12]">
              Find your ideal business entity
            </h1>
            <p className="mt-3 text-[13.5px] text-muted-foreground leading-relaxed">
              Five quick questions. We&apos;ll match you to the entity that fits and lay out the tax &amp; compliance picture for Tax Year 2026–27 (Income-tax Act, 2025).
            </p>

            <ol className="mt-7 space-y-1">
              {QUESTIONS.map((item, idx) => {
                const isCurrent = idx === currentQ;
                const isAnswered = Boolean(answers[item.id]);
                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => onJump(idx)}
                      title={`Question ${idx + 1}: ${item.title}`}
                      className={
                        "group flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors " +
                        (isCurrent ? "bg-primary/[0.07]" : "hover:bg-muted/60")
                      }
                    >
                      <span
                        className={
                          "grid size-7 shrink-0 place-items-center rounded-full border text-[12px] font-bold transition-colors " +
                          (isCurrent
                            ? "border-primary bg-primary text-white"
                            : isAnswered
                              ? "border-primary/40 bg-primary/10 text-primary"
                              : "border-border bg-surface text-muted-foreground")
                        }
                      >
                        {isAnswered && !isCurrent ? <CheckCircle2 className="size-3.5" /> : idx + 1}
                      </span>
                      <span
                        className={
                          "text-[13px] font-medium leading-tight " +
                          (isCurrent ? "text-foreground" : "text-muted-foreground group-hover:text-foreground")
                        }
                      >
                        {stepLabels[idx] ?? `Question ${idx + 1}`}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ol>

            <div className="mt-8 hidden lg:block">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2.5">Entities we compare</div>
              <div className="flex flex-wrap gap-1.5">
                {["Pvt Ltd", "LLP", "Proprietorship", "Partnership", "Trust", "Society", "HUF"].map((s) => (
                  <span key={s} className="rounded-full border border-border bg-surface px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
                    {s}
                  </span>
                ))}
              </div>
            </div>
          </aside>

          {/* Question panel — re-keyed per question so it animates in on each step */}
          <div key={q.id} className="rise-in min-w-0">
            <div className="flex items-center justify-between mb-3">
              <span className="text-[12.5px] font-semibold text-primary">
                Question {stepNum} <span className="font-normal text-muted-foreground">/ {total}</span>
              </span>
              <span className="text-[12.5px] font-medium text-muted-foreground">{pct}% complete</span>
            </div>
            <h2 className="text-xl md:text-[26px] font-display font-semibold tracking-tight leading-snug text-foreground">
              {q.title}
            </h2>
            <div className="mt-3 flex items-start gap-2 rounded-xl bg-primary/[0.06] px-3.5 py-2.5 text-[13px] md:text-sm text-foreground/75 leading-relaxed">
              <Info className="size-4 text-primary mt-0.5 shrink-0" />
              <span>
                <strong className="font-semibold text-foreground">Why we ask:</strong> {q.tip}
              </span>
            </div>

          <div className="mt-5 grid grid-cols-1 gap-2.5" role="radiogroup" aria-label={q.title}>
            {q.options.map((opt, oi) => {
              const isSelected = selected === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => onSelect(q.id, opt.value)}
                  style={{ animationDelay: `${120 + oi * 70}ms` }}
                  className={
                    "sf-rise group text-left flex items-center gap-3.5 p-3.5 md:p-4 rounded-xl border-2 transition-all duration-200 ring-focus " +
                    (isSelected
                      ? "border-primary ring-2 ring-primary/15 bg-primary/[0.05] shadow-[0_6px_20px_-8px_oklch(0.55_0.2_255_/_0.45)]"
                      : "border-border hover:border-primary/50 hover:-translate-y-0.5 hover:shadow-card bg-surface")
                  }
                >
                  <span
                    className={
                      "grid size-8 place-items-center rounded-lg text-sm font-bold shrink-0 transition-colors " +
                      (isSelected
                        ? "bg-primary text-white"
                        : "bg-muted text-muted-foreground group-hover:bg-primary/10 group-hover:text-primary")
                    }
                  >
                    {isSelected ? <CheckCircle2 className="size-4" /> : String.fromCharCode(65 + oi)}
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-sm md:text-base font-semibold text-foreground leading-snug">
                      {opt.label}
                    </span>
                    <span className="block text-xs md:text-sm text-muted-foreground mt-1 leading-relaxed">
                      {opt.helper}
                    </span>
                  </span>
                  <ArrowRight
                    className={
                      "size-4 shrink-0 transition-all " +
                      (isSelected
                        ? "text-primary opacity-100"
                        : "text-muted-foreground/40 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0")
                    }
                  />
                </button>
              );
            })}
          </div>

          {showValidation && (
            <p className="mt-4 text-xs font-medium text-destructive">Please choose one option to continue.</p>
          )}

            <div className="mt-8 flex items-center justify-between">
              <button
                type="button"
                onClick={onPrev}
                disabled={currentQ === 0}
                className="flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40 transition-all cursor-pointer"
              >
                <ArrowLeft className="size-3.5" /> Back
              </button>
              <button
                type="button"
                onClick={onNext}
                className="sf-cta-sheen flex items-center gap-2 px-6 py-3 rounded-xl gradient-brand text-white text-sm font-semibold shadow-brand hover:shadow-elev hover:scale-[1.02] active:scale-95 transition-all cursor-pointer"
              >
                {currentQ === total - 1 ? "See my result" : "Next"}
                <ArrowRight className="size-4" />
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Results                                                                    */
/* -------------------------------------------------------------------------- */

function ResultsView(props: {
  recommendedId: EntityId;
  comparedId: EntityId;
  ranked: { id: EntityId; score: number }[];
  answers: Record<string, string>;
  detailsOpen: boolean;
  detailTab: "tax" | "compliance";
  onToggleDetails: () => void;
  onDetailTab: (t: "tax" | "compliance") => void;
  onCompare: (id: EntityId) => void;
  profit: number;
  onProfit: (v: number) => void;
  taxTab: "h2h" | "all7";
  onTaxTab: (t: "h2h" | "all7") => void;
  charityExempt: boolean;
  onCharityExempt: (v: boolean) => void;
  onEdit: () => void;
  onReset: () => void;
}) {
  const {
    recommendedId,
    comparedId,
    ranked,
    answers,
    detailsOpen,
    detailTab,
    onToggleDetails,
    onDetailTab,
    onCompare,
    profit,
    onProfit,
    taxTab,
    onTaxTab,
    charityExempt,
    onCharityExempt,
    onEdit,
    onReset,
  } = props;

  const rec = ENTITIES[recommendedId];
  const cmp = ENTITIES[comparedId];
  const topScore = ranked[0]?.score ?? 0;
  const matchPct = computeMatchPercentage(topScore);
  const fitBullets = buildFitBullets(recommendedId, answers);
  const whyNot = getWhyNotReasons(recommendedId, comparedId);
  const top3 = ranked.slice(0, 3);

  return (
    <div>
      {/* Compact result header — matches the questionnaire's lighter look
          instead of the old full-width navy hero. */}
      <div className="h-1 w-full gradient-brand" />

      <div className="max-w-5xl mx-auto px-5 md:px-8 py-8 md:py-10 space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="max-w-2xl">
            <div className="label-eyebrow text-primary mb-2 inline-flex items-center gap-1.5">
              <Sparkles className="size-3.5" /> Your personalised result
            </div>
            <h1 className="text-2xl md:text-[32px] font-display font-semibold tracking-tight leading-[1.12]">
              Here&apos;s the entity that fits best
            </h1>
            <p className="mt-3 text-[14px] text-muted-foreground leading-relaxed max-w-xl">
              Based on your answers — with the tax, compliance and cost trade-offs laid out, and a one-click path to start your registration.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onEdit}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-medium hover:bg-muted transition-colors cursor-pointer"
            >
              <ArrowLeft className="size-3.5" /> Edit answers
            </button>
            <button
              type="button"
              onClick={onReset}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-medium hover:bg-muted transition-colors cursor-pointer"
            >
              <RotateCcw className="size-3.5" /> Start over
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-border bg-surface text-xs font-medium hover:bg-muted transition-colors cursor-pointer"
            >
              <Printer className="size-3.5" /> Print
            </button>
          </div>
        </div>

        {/* Recommendation + suitability */}
        <div className="sf-rise grid grid-cols-1 lg:grid-cols-[1.6fr_1fr] gap-5" style={{ animationDelay: "60ms" }}>
          {/* Recommended card */}
          <div className="rounded-2xl border border-primary/25 bg-surface shadow-card overflow-hidden">
            {/* Gradient header band with the live match ring */}
            <div className="relative overflow-hidden gradient-hero px-5 md:px-7 py-5 text-white">
              <div className="sf-orb absolute -top-10 -right-6 size-32 rounded-full bg-white/15 blur-2xl pointer-events-none" aria-hidden />
              <div className="relative flex items-center justify-between gap-4">
                <div className="min-w-0">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/20 text-[11px] font-bold tracking-wide">
                    <Sparkles className="size-3.5" /> Best match for you
                  </span>
                  <h2 className="text-xl md:text-2xl font-semibold tracking-tight mt-2.5 leading-snug">{rec.name}</h2>
                  <p className="text-[11px] mono uppercase tracking-widest text-white/70 mt-1">Governed by {rec.act}</p>
                </div>
                <MatchRing pct={matchPct} />
              </div>
            </div>
            <div className="p-5 md:p-6">
              <p className="text-sm text-muted-foreground leading-relaxed">{rec.tagline}</p>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                <HighlightChip icon={ShieldCheck} label="Liability" value={rec.highlights.liability} />
                <HighlightChip icon={Scale} label="Identity" value={rec.highlights.identity} />
                <HighlightChip icon={Calculator} label="Yearly cost" value={rec.costs.totalRange} />
              </div>

              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mt-5 mb-2.5">
                Why this fits your business
              </p>
              <ul className="space-y-2.5 text-sm text-foreground/90">
                {fitBullets.map((text, i) => (
                  <li key={i} className="sf-rise flex items-start gap-2.5" style={{ animationDelay: `${200 + i * 70}ms` }}>
                    <CheckCircle2 className="size-4 text-primary mt-0.5 shrink-0" />
                    <LeadBullet text={text} />
                  </li>
                ))}
              </ul>

              <div className="mt-6 flex flex-wrap gap-2.5">
                <Link
                  to="/m/$slug"
                  params={{ slug: rec.wizardSlug }}
                  className="sf-cta-sheen flex items-center gap-2 px-5 py-2.5 rounded-lg gradient-brand text-white text-sm font-semibold shadow-brand hover:shadow-elev hover:scale-[1.02] active:scale-95 transition-all"
                >
                  Start {rec.shortName} registration <ArrowRight className="size-4" />
                </Link>
                <Link
                  to="/m/$slug"
                  params={{ slug: cmp.wizardSlug }}
                  className="flex items-center gap-2 px-4 py-2.5 rounded-lg border border-border bg-surface text-sm font-medium hover:border-primary/50 hover:bg-muted transition-colors"
                >
                  Or file as {cmp.shortName}
                </Link>
              </div>
            </div>
          </div>

          {/* Suitability ranking */}
          <div className="rounded-2xl border border-border bg-surface shadow-card p-5 md:p-6">
            <div className="flex items-center gap-2 mb-4">
              <TrendingUp className="size-4 text-primary" />
              <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground">Top matches for you</p>
            </div>
            <div className="space-y-4">
              {top3.map((item, idx) => {
                const e = ENTITIES[item.id];
                const pct =
                  idx === 0
                    ? matchPct
                    : Math.max(32, matchPct - Math.max(9, Math.round((topScore - item.score) * 0.45)));
                const barColor = idx === 0 ? "bg-primary" : idx === 1 ? "bg-primary/55" : "bg-muted-foreground/40";
                return (
                  <div key={item.id}>
                    <div className="flex items-center justify-between text-xs mb-1.5">
                      <span className={idx === 0 ? "text-primary font-bold" : "text-foreground/80 font-semibold"}>
                        {idx + 1}. {e.name}
                      </span>
                      <span className="font-bold text-muted-foreground tabular-nums">{pct}%</span>
                    </div>
                    <AnimatedBar pct={pct} className={barColor} delay={idx * 140} />
                  </div>
                );
              })}
            </div>
            <p className="mt-5 text-[11px] text-muted-foreground leading-relaxed">
              Match scores weigh your goal, number of owners, funding plan, equity needs and profit strategy. This is
              guidance, not legal advice — talk to an advisor before you file.
            </p>
          </div>
        </div>

        {/* Why not the alternative */}
        <div className="sf-rise rounded-2xl border border-border bg-surface shadow-card overflow-hidden" style={{ animationDelay: "140ms" }}>
          <div className="bg-navy text-navy-foreground px-5 md:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
            <h3 className="text-base md:text-lg font-semibold leading-snug">Why not {cmp.name}?</h3>
            <label className="flex items-center gap-2 text-xs text-navy-foreground/80">
              Compare with
              <select
                value={comparedId}
                onChange={(e) => onCompare(e.target.value as EntityId)}
                className="bg-surface text-foreground border border-border rounded-lg px-2.5 py-1.5 text-xs font-medium ring-focus"
              >
                {(Object.values(ENTITIES) as Entity[])
                  .filter((e) => e.id !== recommendedId)
                  .map((e) => (
                    <option key={e.id} value={e.id}>
                      {e.name}
                    </option>
                  ))}
              </select>
            </label>
          </div>
          <ul className="p-5 md:p-6 space-y-3 text-sm text-foreground/90">
            {whyNot.map((text, i) => (
              <li key={i} className="flex items-start gap-2.5">
                <span className="mt-1.5 size-2 rounded-full bg-warning shrink-0" />
                <LeadBullet text={text} />
              </li>
            ))}
          </ul>
        </div>

        {/* Detailed comparison (collapsible) */}
        <div className="sf-rise rounded-2xl border border-border bg-surface shadow-card overflow-hidden" style={{ animationDelay: "200ms" }}>
          <button
            type="button"
            onClick={onToggleDetails}
            className="w-full flex items-center justify-between gap-3 px-5 md:px-6 py-4 text-left hover:bg-muted/40 transition-colors cursor-pointer"
          >
            <span className="text-sm font-semibold text-foreground">
              {rec.name} vs {cmp.name} — full tax &amp; compliance breakdown
            </span>
            <span className="text-xs font-medium text-primary shrink-0">
              {detailsOpen ? "Hide details ↑" : "Show details →"}
            </span>
          </button>
          {detailsOpen && (
            <div className="border-t border-border p-5 md:p-6">
              <div className="flex gap-1 border-b border-border mb-5">
                {(["tax", "compliance"] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => onDetailTab(t)}
                    className={
                      "px-4 py-2.5 text-sm font-semibold border-b-2 -mb-px transition cursor-pointer " +
                      (detailTab === t
                        ? "border-primary text-primary"
                        : "border-transparent text-muted-foreground hover:text-foreground")
                    }
                  >
                    {t === "tax" ? "Income Tax (Tax Year 2026–27)" : "Annual Compliances"}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {[
                  { entity: rec, isRec: true },
                  { entity: cmp, isRec: false },
                ].map(({ entity, isRec }) =>
                  detailTab === "tax" ? (
                    <TaxDetailCard key={entity.id} entity={entity} isRec={isRec} />
                  ) : (
                    <ComplianceDetailCard key={entity.id} entity={entity} isRec={isRec} />
                  ),
                )}
              </div>
            </div>
          )}
        </div>

        {/* Tax calculator */}
        <TaxCalculator
          recommendedId={recommendedId}
          comparedId={comparedId}
          profit={profit}
          onProfit={onProfit}
          taxTab={taxTab}
          onTaxTab={onTaxTab}
          charityExempt={charityExempt}
          onCharityExempt={onCharityExempt}
        />
      </div>
    </div>
  );
}

function HighlightChip({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-lg border border-border bg-surface px-3 py-2.5 hover-lift hover:border-primary/40 transition-colors">
      <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
        <Icon className="size-3 text-primary" /> {label}
      </div>
      <div className="text-xs font-semibold text-foreground mt-1 leading-snug">{value}</div>
    </div>
  );
}

function TaxDetailCard({ entity, isRec }: { entity: Entity; isRec: boolean }) {
  const accent = isRec ? "border-primary/30 bg-primary/[0.04]" : "border-border-strong bg-muted/40";
  const dot = isRec ? "bg-primary" : "bg-muted-foreground/60";
  return (
    <div className={`sf-rise rounded-xl border p-5 flex flex-col justify-between ${accent}`} style={{ animationDelay: isRec ? "0ms" : "90ms" }}>
      <div>
        <div className="flex items-center justify-between gap-2 mb-3">
          <h5 className="font-bold text-base text-foreground">{entity.name}</h5>
          <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${isRec ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
            {isRec ? "Recommended" : "Alternative"}
          </span>
        </div>
        <div className="bg-surface rounded-lg p-3.5 border border-border mb-4">
          <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Applicable tax rate</p>
          <p className="text-sm font-bold text-foreground mt-1">{entity.tax.rateSummary}</p>
        </div>
        <p className="text-xs font-bold uppercase tracking-wider text-muted-foreground mb-2">Key tax highlights</p>
        <ul className="space-y-2 text-sm text-foreground/80 mb-4">
          {entity.tax.details.map((d, i) => (
            <li key={i} className="flex items-start gap-2">
              <span className={`mt-1.5 size-1.5 rounded-full ${dot} shrink-0`} />
              <span>{d}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="bg-surface rounded-lg p-3.5 border border-border">
        <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">Taking profits out</p>
        <p className="text-xs md:text-sm text-foreground/80 mt-1 leading-relaxed">{entity.tax.profitWithdrawal}</p>
      </div>
    </div>
  );
}

function ComplianceDetailCard({ entity, isRec }: { entity: Entity; isRec: boolean }) {
  const accent = isRec ? "border-primary/30 bg-primary/[0.04]" : "border-border-strong bg-muted/40";
  const blocks: { title: string; items: string[]; dot: string }[] = [
    { title: "ROC / Registrar", items: entity.compliance.roc, dot: "bg-primary" },
    { title: "Income tax & audit", items: entity.compliance.incomeTax, dot: "bg-primary/60" },
    { title: "Other (GST / TDS / special)", items: entity.compliance.other, dot: "bg-muted-foreground/60" },
  ];
  return (
    <div className={`sf-rise rounded-xl border p-5 space-y-4 ${accent}`} style={{ animationDelay: isRec ? "0ms" : "90ms" }}>
      <div className="flex items-center justify-between gap-2">
        <h5 className="font-bold text-base text-foreground">{entity.name}</h5>
        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${isRec ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
          {isRec ? "Recommended" : "Alternative"}
        </span>
      </div>
      {blocks.map((b) => (
        <div key={b.title} className="bg-surface rounded-lg p-4 border border-border">
          <p className="text-xs font-bold uppercase tracking-wider text-foreground/70 mb-2">{b.title}</p>
          <ul className="space-y-1.5 text-xs md:text-sm text-foreground/80">
            {b.items.map((item, i) => (
              <li key={i} className="flex items-start gap-2">
                <span className={`mt-1.5 size-1.5 rounded-full ${b.dot} shrink-0`} />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/* Tax calculator                                                             */
/* -------------------------------------------------------------------------- */

function TaxCalculator({
  recommendedId,
  comparedId,
  profit,
  onProfit,
  taxTab,
  onTaxTab,
  charityExempt,
  onCharityExempt,
}: {
  recommendedId: EntityId;
  comparedId: EntityId;
  profit: number;
  onProfit: (v: number) => void;
  taxTab: "h2h" | "all7";
  onTaxTab: (t: "h2h" | "all7") => void;
  charityExempt: boolean;
  onCharityExempt: (v: boolean) => void;
}) {
  const entA = ENTITIES[recommendedId];
  const entB = ENTITIES[comparedId];
  const resA = useMemo(() => calculateEntityTax(recommendedId, profit, charityExempt), [recommendedId, profit, charityExempt]);
  const resB = useMemo(() => calculateEntityTax(comparedId, profit, charityExempt), [comparedId, profit, charityExempt]);
  const allResults = useMemo(
    () => ENTITY_ORDER_ALL7.map((id) => calculateEntityTax(id, profit, charityExempt)),
    [profit, charityExempt],
  );
  const minTax = Math.min(...allResults.map((r) => r.totalTax));
  const diff = Math.round(resB.totalTax - resA.totalTax);
  const insight = getTaxInsightLine(resA, resB, profit);
  const involvesCharity = [recommendedId, comparedId, ...ENTITY_ORDER_ALL7].some((id) => id === "trust" || id === "society");

  return (
    <div className="sf-rise rounded-2xl border border-border bg-surface shadow-card overflow-hidden" style={{ animationDelay: "260ms" }}>
      <div className="relative overflow-hidden bg-navy text-navy-foreground px-5 md:px-6 py-5">
        <div className="sf-orb-2 absolute -bottom-12 -right-8 size-40 rounded-full bg-primary/20 blur-3xl pointer-events-none" aria-hidden />
        <div className="relative flex items-center gap-2">
          <Calculator className="size-5 text-primary" />
          <h3 className="text-base md:text-xl font-semibold tracking-tight">Interactive Tax Calculator & Savings Estimator</h3>
        </div>
        <p className="text-xs text-navy-foreground/70 mt-1">Estimated entity-level income tax for India, Tax Year 2026–27.</p>

        {/* Profit control */}
        <div className="mt-5 grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-4 items-end">
          <div>
            <label className="text-[11px] font-bold uppercase tracking-wider text-navy-foreground/70">
              Annual net profit
            </label>
            <div className="mt-1.5 flex items-center gap-3">
              <input
                type="number"
                min={0}
                max={30000000}
                value={profit}
                onChange={(e) => onProfit(Math.max(0, Math.min(30000000, parseInt(e.target.value, 10) || 0)))}
                className="w-40 bg-surface text-foreground border border-border rounded-lg px-3 py-2 text-sm font-semibold ring-focus"
              />
              <span className="text-lg font-bold text-white">{formatINR(profit)}</span>
            </div>
            <input
              type="range"
              min={100000}
              max={30000000}
              step={50000}
              value={Math.max(100000, Math.min(30000000, profit))}
              onChange={(e) => onProfit(parseInt(e.target.value, 10))}
              className="mt-3 w-full accent-primary cursor-pointer"
            />
          </div>
          {involvesCharity && (
            <div className="shrink-0">
              <label className="text-[11px] font-bold uppercase tracking-wider text-navy-foreground/70 block mb-1.5">
                Trust / Society status
              </label>
              <div className="inline-flex rounded-lg bg-white/10 p-1">
                <button
                  type="button"
                  onClick={() => onCharityExempt(true)}
                  className={
                    "px-2.5 py-1.5 rounded-md text-xs font-bold transition cursor-pointer " +
                    (charityExempt ? "bg-primary text-white" : "text-navy-foreground/70 hover:text-white")
                  }
                >
                  Charitable (exempt)
                </button>
                <button
                  type="button"
                  onClick={() => onCharityExempt(false)}
                  className={
                    "px-2.5 py-1.5 rounded-md text-xs font-semibold transition cursor-pointer " +
                    (!charityExempt ? "bg-warning text-white" : "text-navy-foreground/70 hover:text-white")
                  }
                >
                  Taxable
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Presets */}
        <div className="mt-4 flex flex-wrap gap-2">
          {PROFIT_PRESETS.map((amt) => (
            <button
              key={amt}
              type="button"
              onClick={() => onProfit(amt)}
              className={
                "px-3 py-1.5 rounded-full text-xs font-semibold border transition cursor-pointer " +
                (profit === amt
                  ? "bg-white text-navy border-white"
                  : "bg-transparent text-navy-foreground/80 border-white/25 hover:border-white/60")
              }
            >
              {amt >= 10000000 ? `₹${amt / 10000000} Cr` : `₹${amt / 100000}L`}
            </button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b border-border px-5 md:px-6 pt-3">
        {(["h2h", "all7"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => onTaxTab(t)}
            className={
              "px-3 md:px-4 py-2.5 text-xs md:text-sm font-bold border-b-2 -mb-px transition cursor-pointer " +
              (taxTab === t ? "border-primary text-primary" : "border-transparent text-muted-foreground hover:text-foreground")
            }
          >
            {t === "h2h" ? `${entA.shortName} vs. ${entB.shortName}` : "Compare all 7 entities"}
          </button>
        ))}
      </div>

      <div className="p-5 md:p-6">
        {taxTab === "h2h" ? (
          <div className="space-y-4">
            {/* Savings banner */}
            <div
              className={
                "sf-pop rounded-xl p-4 md:p-5 border-2 flex flex-col sm:flex-row sm:items-center justify-between gap-3 " +
                (Math.abs(diff) < 50
                  ? "border-border bg-muted/50"
                  : diff > 0
                    ? "border-primary/40 bg-primary/[0.06]"
                    : "border-warning/40 bg-warning/[0.06]")
              }
            >
              <div>
                <p className="text-sm md:text-base font-bold text-foreground">
                  {Math.abs(diff) < 50
                    ? `Same estimated entity tax: ${formatINR(resA.totalTax)}/year`
                    : diff > 0
                      ? `Estimated tax saving of ${formatINR(diff)}/year with ${entA.name} vs. ${entB.shortName}`
                      : `${entB.name} is ${formatINR(Math.abs(diff))}/year lower than ${entA.shortName}`}
                </p>
                <p className="text-xs md:text-sm text-muted-foreground mt-1">{insight}</p>
              </div>
              <span
                className={
                  "px-3.5 py-1.5 rounded-full text-xs font-bold shrink-0 self-start sm:self-center " +
                  (Math.abs(diff) < 50
                    ? "bg-muted-foreground/15 text-foreground/80"
                    : diff > 0
                      ? "bg-primary text-white"
                      : "bg-warning text-white")
                }
              >
                {Math.abs(diff) < 50
                  ? "Equal tax"
                  : diff > 0
                    ? `${entA.shortName} saves ${formatINR(diff)}`
                    : `${entB.shortName} lower by ${formatINR(Math.abs(diff))}`}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                { ent: entA, res: resA, isRec: true },
                { ent: entB, res: resB, isRec: false },
              ].map(({ ent, res, isRec }) => (
                <TaxBreakdownCard key={ent.id} ent={ent} res={res} isRec={isRec} />
              ))}
            </div>
          </div>
        ) : (
          <All7Table allResults={allResults} minTax={minTax} recommendedId={recommendedId} />
        )}

        <p className="mt-5 text-[11px] text-muted-foreground leading-relaxed">
          Estimates only, for entity-level income tax under the Income-tax Act 2025 (Tax Year 2026–27). They exclude GST, TDS,
          personal tax on salary/dividends and state levies. Confirm with an advisor before filing.
        </p>
      </div>
    </div>
  );
}

function TaxBreakdownCard({ ent, res, isRec }: { ent: Entity; res: TaxResult; isRec: boolean }) {
  const accent = isRec ? "border-primary/30 bg-primary/[0.04]" : "border-border-strong bg-muted/40";
  const rows: { label: string; value: string }[] = [
    { label: "Annual net profit", value: formatINR(res.income) },
    { label: "Base income tax", value: formatINR(res.baseTax) },
    { label: "Surcharge", value: formatINR(res.surcharge) },
    { label: "Health & Education Cess (4%)", value: formatINR(res.cess) },
  ];
  return (
    <div className={`sf-rise rounded-xl border-2 p-4 md:p-5 flex flex-col justify-between ${accent}`} style={{ animationDelay: isRec ? "0ms" : "90ms" }}>
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider mb-1 ${isRec ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"}`}>
              {isRec ? "Recommended" : "Alternative"}
            </span>
            <h4 className="text-base md:text-lg font-bold text-foreground leading-snug">{ent.name}</h4>
            <p className="text-[11px] text-muted-foreground mt-0.5">{res.regimeLabel}</p>
          </div>
          <div className="text-right shrink-0">
            <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Effective rate</p>
            <p className={`text-lg md:text-xl font-bold ${res.isExempt ? "text-primary" : "text-foreground"}`}>
              {res.isExempt ? "0%" : `${res.effectiveRate.toFixed(2)}%`}
            </p>
          </div>
        </div>
        <div className="bg-surface rounded-xl border border-border divide-y divide-border/70 text-xs md:text-sm">
          {rows.map((r) => (
            <div key={r.label} className="flex items-center justify-between px-3.5 py-2.5">
              <span className="text-muted-foreground">{r.label}</span>
              <span className="font-semibold text-foreground mono">{r.value}</span>
            </div>
          ))}
          <div className="flex items-center justify-between px-3.5 py-3 bg-muted/50 font-bold">
            <span className="text-foreground">Total estimated tax</span>
            <span className={`text-base mono ${res.isExempt ? "text-primary" : "text-foreground"}`}>{formatINR(res.totalTax)}</span>
          </div>
          <div className="flex items-center justify-between px-3.5 py-3 bg-primary/[0.06] font-bold">
            <span className="text-foreground">Net profit after tax</span>
            <span className="text-base text-primary mono">{formatINR(res.postTaxProfit)}</span>
          </div>
        </div>
      </div>
      <p className="mt-3 text-xs text-muted-foreground leading-relaxed bg-surface rounded-lg p-3 border border-border">
        <strong className="text-foreground">Note:</strong> {res.laymanNote}
      </p>
    </div>
  );
}

function All7Table({
  allResults,
  minTax,
  recommendedId,
}: {
  allResults: TaxResult[];
  minTax: number;
  recommendedId: EntityId;
}) {
  const barColorFor = (res: TaxResult) =>
    res.isExempt || res.effectiveRate <= 15 ? "bg-primary" : res.effectiveRate <= 26 ? "bg-primary/55" : "bg-warning";

  return (
    <div>
      {/* Mobile cards */}
      <div className="md:hidden space-y-3">
        {allResults.map((res) => {
          const ent = ENTITIES[res.entityId];
          const isRec = res.entityId === recommendedId;
          const isLowest = Math.abs(res.totalTax - minTax) < 1;
          const barWidth = Math.max(res.effectiveRate > 0 ? 4 : 0, Math.min(100, Math.round((res.effectiveRate / 40) * 100)));
          return (
            <div key={res.entityId} className={"rounded-xl border-2 p-3.5 " + (isRec ? "border-primary/40 bg-primary/[0.05]" : "border-border bg-surface")}>
              <div className="flex flex-wrap items-center justify-between gap-1.5">
                <h4 className="text-sm font-bold text-foreground">{ent.name}</h4>
                <div className="flex flex-wrap items-center gap-1">
                  {isRec && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-white uppercase tracking-wider">Recommended</span>}
                  {isLowest && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-300 uppercase tracking-wider">Lowest tax</span>}
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground mt-0.5">{res.regimeLabel}</p>
              <div className="mt-3">
                <div className="flex items-center justify-between text-xs font-bold mb-1">
                  <span className="text-muted-foreground font-medium">Effective rate</span>
                  <span className={res.isExempt ? "text-primary" : "text-foreground"}>
                    {res.isExempt ? "0.00% (Exempt)" : `${res.effectiveRate.toFixed(2)}%`}
                  </span>
                </div>
                <AnimatedBar pct={barWidth} className={barColorFor(res)} />
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2 pt-2.5 border-t border-border">
                <div>
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Est. tax</p>
                  <p className="text-sm font-bold text-foreground mono mt-0.5">{formatINR(res.totalTax)}</p>
                </div>
                <div className="text-right">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Post-tax profit</p>
                  <p className="text-sm font-bold text-primary mono mt-0.5">{formatINR(res.postTaxProfit)}</p>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Desktop table */}
      <div className="hidden md:block overflow-x-auto">
        <table className="w-full text-left border-collapse rounded-xl overflow-hidden border border-border">
          <thead>
            <tr className="bg-navy text-navy-foreground text-sm">
              <th className="py-3.5 px-4 font-semibold">Entity</th>
              <th className="py-3.5 px-4 font-semibold">Effective tax rate</th>
              <th className="py-3.5 px-4 font-semibold text-right">Total estimated tax</th>
              <th className="py-3.5 px-4 font-semibold text-right">Post-tax profit</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border text-sm bg-surface">
            {allResults.map((res) => {
              const ent = ENTITIES[res.entityId];
              const isRec = res.entityId === recommendedId;
              const isLowest = Math.abs(res.totalTax - minTax) < 1;
              const barWidth = Math.max(res.effectiveRate > 0 ? 4 : 0, Math.min(100, Math.round((res.effectiveRate / 40) * 100)));
              return (
                <tr key={res.entityId} className={isRec ? "bg-primary/[0.06]" : "hover:bg-muted/40 transition"}>
                  <td className="py-3.5 px-4">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-bold text-foreground">{ent.name}</span>
                      {isRec && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-primary text-white uppercase tracking-wider">Recommended</span>}
                      {isLowest && <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700 border border-amber-300 uppercase tracking-wider">Lowest tax</span>}
                    </div>
                    <p className="text-[11px] text-muted-foreground mt-0.5">{res.regimeLabel}</p>
                  </td>
                  <td className="py-3.5 px-4 min-w-[160px]">
                    <div className="flex items-center justify-between text-xs font-bold mb-1">
                      <span className={res.isExempt ? "text-primary" : "text-foreground"}>
                        {res.isExempt ? "0.00% (Exempt)" : `${res.effectiveRate.toFixed(2)}%`}
                      </span>
                    </div>
                    <AnimatedBar pct={barWidth} className={barColorFor(res)} />
                  </td>
                  <td className="py-3.5 px-4 text-right font-bold text-foreground mono whitespace-nowrap">{formatINR(res.totalTax)}</td>
                  <td className="py-3.5 px-4 text-right font-bold text-primary mono whitespace-nowrap">{formatINR(res.postTaxProfit)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
