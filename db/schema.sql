-- Supabase Database Schema for Plant Monitoring System
-- WARNING: This schema is for reference only and is not meant to be run directly.
-- Table order and constraints may not be valid for execution.

-- Plants Table
CREATE TABLE public.plants (
  id uuid NOT NULL DEFAULT gen_random_uuid(),
  name text,
  created_at timestamp with time zone DEFAULT now(),
  owner_id uuid,
  CONSTRAINT plants_pkey PRIMARY KEY (id),
  CONSTRAINT plants_owner_id_fkey FOREIGN KEY (owner_id) REFERENCES auth.users(id)
);

-- Measurements Table
CREATE TABLE public.measurements (
  id bigint NOT NULL DEFAULT nextval('measurements_id_seq'::regclass),
  plant_id uuid NOT NULL,
  timestamp timestamp with time zone NOT NULL DEFAULT now(),
  weight double precision NOT NULL CHECK (weight >= 0::double precision),
  moisture double precision,
  week integer CHECK (week >= 1 AND week <= 53),
  temperature numeric,
  humidity numeric,
  CONSTRAINT measurements_pkey PRIMARY KEY (id),
  CONSTRAINT measurements_plant_id_fkey FOREIGN KEY (plant_id) REFERENCES public.plants(id)
);

-- Pump Commands Table
CREATE TABLE public.pump_commands (
  id bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
  plant_id uuid NOT NULL,
  action text NOT NULL CHECK (action = ANY (ARRAY['on'::text, 'off'::text])),
  target_weight numeric,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  created_by uuid,
  CONSTRAINT pump_commands_pkey PRIMARY KEY (id),
  CONSTRAINT pump_commands_plant_id_fkey FOREIGN KEY (plant_id) REFERENCES public.plants(id),
  CONSTRAINT pump_commands_created_by_fkey FOREIGN KEY (created_by) REFERENCES auth.users(id)
);

-- Sensor Configuration Table
CREATE TABLE public.sensor_config (
  plant_id uuid NOT NULL,
  weight_dry numeric,
  updated_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_by uuid,
  target_weight numeric,
  CONSTRAINT sensor_config_pkey PRIMARY KEY (plant_id),
  CONSTRAINT sensor_config_plant_id_fkey FOREIGN KEY (plant_id) REFERENCES public.plants(id),
  CONSTRAINT sensor_config_updated_by_fkey FOREIGN KEY (updated_by) REFERENCES auth.users(id)
);

-- Row Level Security Policies
-- Example: Allow public inserts to measurements (adjust for production)
CREATE POLICY "Allow insert from ESP"
ON public.measurements
AS PERMISSIVE
FOR INSERT
TO public
WITH CHECK (true);

-- Indexes for performance
CREATE INDEX idx_measurements_plant_id ON public.measurements(plant_id);
CREATE INDEX idx_measurements_timestamp ON public.measurements(timestamp DESC);
CREATE INDEX idx_pump_commands_plant_id ON public.pump_commands(plant_id);
