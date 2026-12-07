-- Lagan: more invitation designs. Run after 0002_invitations.sql.
--
-- 0002 limited `invitations.design` to 'dhoka'. This widens it to every design the app ships.
-- The list must match INVITE_DESIGNS in src/lib/types.ts (src/components/invite/designs/meta.test.ts checks this).
-- Existing rows are untouched: 'dhoka' stays valid.

alter table invitations drop constraint if exists invitations_design_check;
alter table invitations add constraint invitations_design_check
  check (design in ('dhoka', 'envelope', 'himal', 'diyo', 'kamal', 'mandala', 'mehendi'));
