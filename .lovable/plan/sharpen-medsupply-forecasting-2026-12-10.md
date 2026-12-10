# Sharpen MedSupply forecasting

## What will change
- Add low/expected/high demand projections from historical variability, while retaining weekday and scenario effects.
- Model simulated supplier on-time reliability and delivery-time ranges, and show how they shift stockout and reorder risk.
- Compare safe transfer candidates using arrival timing, donor cover, transport cost, and near-expiry stock; explain the trade-offs behind the selected option.
- Update the Predictions view and model transparency notes so users can inspect these signals without treating simulated inputs as verified operational data.
- Add focused model tests for uncertainty bounds, supplier reliability effects, and transfer ranking.

## Technical approach
Keep calculations in `src/features/medsupply/model.ts`, display changes in the existing MedSupply prediction and transfer views, and use the existing scoped styles. Preserve human approval, donor safety-stock, and simulation-only guardrails. No backend or external supplier data will be added.
