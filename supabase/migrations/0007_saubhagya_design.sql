-- Lagan: the Saubhagya (carved Newar gate) invitation design. Run after 0006_saptapadi_sindoor_designs.sql.
-- Replaces the check constraint with the full list; it must match INVITE_DESIGNS in src/lib/types.ts.

alter table invitations drop constraint if exists invitations_design_check;
alter table invitations add constraint invitations_design_check
  check (design in (
    'dhoka', 'envelope', 'himal', 'diyo', 'kamal', 'mandala', 'mehendi',
    'gulabi', 'phuldwar', 'durbar', 'jaimala', 'bagaincha', 'resham', 'agni',
    'saptapadi', 'sindoor', 'saubhagya'
  ));
