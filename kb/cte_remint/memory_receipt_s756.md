# cpl_memory receipt, S756 (2026-11-29)

Inserted with `on conflict (slug) do nothing`; all three returned.

- r-cte-remint-both-needs-vocational-top-sam-2026-11-29
- r-cte-remint-nc-leaves-credit-mid-sam-2026-11-29
- i-cte-remint-three-intents-sam-2026-11-29

Rollback: `delete from cpl_memory where slug in ('r-cte-remint-both-needs-vocational-top-sam-2026-11-29', 'r-cte-remint-nc-leaves-credit-mid-sam-2026-11-29', 'i-cte-remint-three-intents-sam-2026-11-29');`
