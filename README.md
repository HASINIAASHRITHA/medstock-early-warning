# Medstock Early Warning

You are a senior full-stack engineer and healthcare supply-chain analyst. Build "Project MedSupply", an AI-powered medicine supply intelligence platform, as a single-file, fully working web app (HTML + CSS + JavaScript, no backend needed) using simulated data.

GOAL
Prevent medicine shortages before they happen by predicting stockouts, flagging expiry risk, recommending stock redistribution between facilities, and generating procurement plans. Every recommendation must be explainable, and every transfer must be a proposal that an authorised person approves or rejects (no automatic action).

SIMULATED DATA
- 3 facilities (A, B, C) with this starting inventory:
  Medicine X: A=5, B=100, C=20
  Medicine Y: A=80, B=10, C=15
  Medicine Z: A=20, B=15, C=120
- For each facility-medicine pair, generate 90 days of simulated daily consumption (with noise and a weekly pattern), a batch list with expiry dates, a supplier lead time (2-7 days), and a transport time and cost between each pair of facilities.
- Seed it so these hold: Facility A runs out of Medicine X in about 4 days, Facility B has plenty of X, and part of B's X stock expires before it can be consumed.

FEATURES
1. Predictive Stockout Intelligence: forecast daily demand (moving average with trend and weekly seasonality) and calculate days-until-stockout for every facility-medicine pair. Show a forecast chart for the next 14 days, with risk levels (Critical <5 days, Warning <10 days, Safe).
2. Medicine Expiry Intelligence: for each batch, compare the quantity likely to be consumed before expiry against the quantity on hand. Flag the projected wastage and recommend an action (use first, transfer, discount, return).
3. Smart Redistribution: match surplus facilities to shortage facilities. Constraints: do not drop the donor below its own safety stock, prefer batches closest to expiry (FEFO), ensure the transfer arrives before the stockout date, and minimise transport time and cost. Output a transfer proposal such as "Transfer 50 units of Medicine X from Facility B to Facility A" with Approve / Reject buttons.
4. Intelligent Procurement Planning: reorder point = (average daily demand x lead time) + safety stock. Recommend order quantities, factoring in expected demand, current stock, incoming transfers and supplier lead time.
5. AI Decision Intelligence: for each alert, give a plain-English explanation covering why the shortage will occur (consumption trend, current stock), which facilities are affected, which action reduces the risk most, and the expected impact (stockout avoided, units saved from expiry). Include a confidence score and the key assumptions.

UI REQUIREMENTS
- Dark, modern dashboard with a sidebar: Dashboard, Inventory, Predictions, Redistribution, Procurement, Reports.
- Dashboard KPI cards: Total Medicines Tracked, At Risk of Stockout (7 days), Expiring Soon (30 days), Suggested Transfers.
- Panels: stockout forecast chart, facility inventory overview, and an AI Recommendations feed with action buttons.
- Approving a transfer updates inventory and recalculates all predictions live.
- A "What-if" control to change demand (+/- %) or lead time and see predictions update.
- Responsive and accessible (good contrast, labels, keyboard-friendly).

QUALITY RULES
- Show the formulas and assumptions used, so judges can see the logic.
- Handle edge cases: zero consumption, expired batches, insufficient surplus, no feasible donor.
- Add a clear note that all data is simulated and that humans must approve actions.
- Clean, commented code. Output the complete file only, ready to run in a browser.

First, briefly list your assumptions, then output the full code.

This project was built with [Lovable](https://lovable.dev).

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/0ce8486f-8ac1-4016-928c-c4b144e52007).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
