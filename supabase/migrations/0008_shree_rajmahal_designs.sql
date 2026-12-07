-- Lagan: the Shree (royal heritage) and Raj Mahal (royal palace) invitation designs. Run after 0007_saubhagya_design.sql.
-- Replaces the check constraint with the full list; it must match INVITE_DESIGNS in src/lib/types.ts.

alter table invitations drop constraint if exists invitations_design_check;
alter table invitations add constraint invitations_design_check
  check (design in (
    'dhoka', 'envelope', 'himal', 'diyo', 'kamal', 'mandala', 'mehendi',
    'gulabi', 'phuldwar', 'durbar', 'jaimala', 'bagaincha', 'resham', 'agni',
    'saptapadi', 'sindoor', 'saubhagya', 'shree', 'rajmahal'
  ));
