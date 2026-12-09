export type KommoFieldValue = {
  field_id?: number;
  field_code?: string;
  values: Array<{ value: unknown; enum_id?: number; enum_code?: string }>;
};

export type KommoCustomField = {
  id: number;
  name: string;
  code?: string | null;
  type: string;
  enums?: Array<{ id: number; value: string; code?: string | null }> | null;
};

export type KommoLead = {
  id: number;
  name: string;
  pipeline_id: number;
  status_id: number;
  closed_at?: number | null;
  responsible_user_id?: number;
  loss_reason_id?: number | null;
  custom_fields_values?: KommoFieldValue[] | null;
  _embedded?: { tags?: Array<{ id: number; name: string }> };
};

export type KommoContact = {
  id: number;
  name: string;
  responsible_user_id?: number;
  custom_fields_values?: KommoFieldValue[] | null;
  _embedded?: { leads?: Array<{ id: number }> };
};

export type KommoCompany = {
  id: number;
  name: string;
};
