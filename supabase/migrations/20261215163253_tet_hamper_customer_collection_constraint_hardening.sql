alter table public.tet_hampers
  drop constraint tet_hampers_customer_fields_check,
  add constraint tet_hampers_customer_fields_check check (
    (collection_type='display' and customer_name is null and customer_phone is null and planned_set_count is null and budget_per_set is null)
    or
    (collection_type='customer' and customer_name is not null
      and char_length(btrim(customer_name)) between 1 and 120
      and customer_phone is not null and char_length(btrim(customer_phone)) between 1 and 40
      and planned_set_count is not null and planned_set_count > 0
      and budget_per_set is not null and budget_per_set >= 0)
  );
