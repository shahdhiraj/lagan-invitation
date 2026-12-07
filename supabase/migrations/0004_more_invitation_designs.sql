-- Lagan: six more invitation designs. Run after 0003_invitation_designs.sql.
--
-- Replaces the check constraint with the full list. It must match INVITE_DESIGNS in src/lib/types.ts
-- (src/components/invite/designs/meta.test.ts checks the latest migration against it).
-- Existing rows are untouched: every earlier design stays valid.

alter table invitations drop constraint if exists invitations_design_check;
alter table invitations add constraint invitations_design_check
  check (design in (
    'dhoka', 'envelope', 'himal', 'diyo', 'kamal', 'mandala', 'mehendi',
    'gulabi', 'phuldwar', 'durbar', 'jaimala', 'bagaincha', 'resham'
  ));
