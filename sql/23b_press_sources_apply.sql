\set ON_ERROR_STOP on
\echo '--- APPLY: inserting 8 press sources in ONE transaction ---'
BEGIN;

-- fingerprint of the 22 existing rows, taken before any change
CREATE TEMP TABLE before_hash AS
  SELECT count(*) AS n, md5(string_agg(s::text, '|' ORDER BY s.source_id)) AS h FROM sources s;

DO $$
BEGIN
  IF (SELECT count(*) FROM sources) <> 22 THEN RAISE EXCEPTION 'PRE-CHECK FAILED: sources is not 22'; END IF;
  IF (SELECT max(source_id) FROM sources) <> 'SRC-022' THEN RAISE EXCEPTION 'PRE-CHECK FAILED: max id is not SRC-022'; END IF;
  IF EXISTS (SELECT 1 FROM sources WHERE source_id IN ('SRC-024','SRC-025','SRC-026','SRC-027','SRC-028','SRC-029','SRC-030','SRC-031')) THEN
    RAISE EXCEPTION 'PRE-CHECK FAILED: one of the new IDs already exists'; END IF;
END $$;

INSERT INTO sources (source_id, title, publisher, url, source_type, source_date, snapshot_date) VALUES
('SRC-024','Report on the estimated cost to restore the financial sector affected by the Rasuwa flood, attributed to the National Planning Commission (preliminary estimate); dated 22 Kartik as shown in the excerpt - search excerpt only, full page not read, unverified','OnlineKhabar (Nepali)','https://www.onlinekhabar.com/2026/11/2054063/it-will-cost-rs-65-billion-to-restore-the-financial-sector-affected-by-the-rasuwa-flood','Secondary',NULL,NULL),
('SRC-025','Report on Rasuwa flood damage and reconstruction needs, attributed to National Planning Commission preliminary details - search excerpt only, full page not read, unverified','OnlineKhabar (Nepali)','https://www.onlinekhabar.com/2026/11/2053002/rasuwa-flood-500-million-rupees-damage-to-economy-700-million-rupees-needed-for-reconstruction','Secondary',NULL,NULL),
('SRC-026','Report repeating the reconstruction and recovery total attributed to the National Planning Commission (8 Nov 2026) - search excerpt only, full page not read, unverified','Arthikpati','https://www.arthikpati.com/content/2026/11/08/150948','Secondary',DATE '2026-11-08',NULL),
('SRC-027','Report on Rasuwa flood reconstruction cost (RDNA headline figures) - search excerpt only, full page not read, unverified','OnlineKhabar English','https://english.onlinekhabar.com/nepal-rebuild-rasuwa-floods.html','Secondary',NULL,NULL),
('SRC-028','Report on Nepal post-flood reconstruction cost (RDNA headline figures) - search excerpt only, full page not read, unverified','Sentinel Assam','https://sentinelassam.com/more-news/international/nepals-post-flood-rebuild-to-cost-npr-723-billion-as-damage-to-infrastructure-energy-sector-laid-bare','Secondary',NULL,NULL),
('SRC-029','Report on Rasuwa flood reconstruction cost (RDNA headline figures) - search excerpt only, full page not read, unverified','Meroauto','https://en.meroauto.com/nepal-pegs-rasuwa-flood-reconstruction-cost-at-rs-723-billion/','Secondary',NULL,NULL),
('SRC-030','Report on reconstruction funding required after the flood (RDNA headline figures) - search excerpt only, full page not read, unverified','Ratopati','https://english.ratopati.com/story/80208/477-billion-us-dollars-required-for-post-flood-reconstruction-authority','Secondary',NULL,NULL),
('SRC-031','Rasuwa flood disaster report, PDF (file name dated 20260826); cites OCHA; PDNA under way - search excerpt only, full page not read, unverified','ADRC','https://adrc.asia/publications/disaster_report/pdf/2026/ADRC_FL_NPL_Rasuwa_20260826_EN.pdf','Secondary',NULL,NULL);

DO $$
DECLARE old_h text; new_h text; old_n int; new_n int;
BEGIN
  IF (SELECT count(*) FROM sources) <> 30 THEN RAISE EXCEPTION 'POST-CHECK FAILED: sources is not 30'; END IF;
  SELECT h, n INTO old_h, old_n FROM before_hash;
  SELECT md5(string_agg(s::text, '|' ORDER BY s.source_id)), count(*) INTO new_h, new_n FROM sources s WHERE s.source_id <= 'SRC-022';
  IF new_n <> old_n OR new_h <> old_h THEN RAISE EXCEPTION 'POST-CHECK FAILED: the 22 old rows changed'; END IF;
  IF (SELECT count(*) FROM sources WHERE source_id BETWEEN 'SRC-024' AND 'SRC-031') <> 8 THEN RAISE EXCEPTION 'POST-CHECK FAILED: new rows are not 8'; END IF;
  IF EXISTS (SELECT 1 FROM sources WHERE source_id = 'SRC-023') THEN RAISE EXCEPTION 'POST-CHECK FAILED: SRC-023 must stay unused'; END IF;
  IF EXISTS (SELECT 1 FROM sources WHERE source_id BETWEEN 'SRC-024' AND 'SRC-031' AND source_type <> 'Secondary') THEN RAISE EXCEPTION 'POST-CHECK FAILED: a new row is not Secondary'; END IF;
  IF EXISTS (SELECT 1 FROM sources WHERE source_id BETWEEN 'SRC-024' AND 'SRC-031' AND snapshot_date IS NOT NULL) THEN RAISE EXCEPTION 'POST-CHECK FAILED: snapshot_date not empty'; END IF;
  IF (SELECT count(*) FROM sources WHERE source_id BETWEEN 'SRC-024' AND 'SRC-031' AND source_date IS NOT NULL) <> 1
     OR NOT EXISTS (SELECT 1 FROM sources WHERE source_id = 'SRC-026' AND source_date = DATE '2026-11-08') THEN
    RAISE EXCEPTION 'POST-CHECK FAILED: source_date rule'; END IF;
  IF EXISTS (SELECT 1 FROM sources WHERE source_id BETWEEN 'SRC-024' AND 'SRC-031' AND title NOT LIKE '%search excerpt only, full page not read, unverified') THEN RAISE EXCEPTION 'POST-CHECK FAILED: title suffix'; END IF;
  IF EXISTS (SELECT 1 FROM sources WHERE source_id BETWEEN 'SRC-024' AND 'SRC-031' AND url NOT LIKE 'https://%') THEN RAISE EXCEPTION 'POST-CHECK FAILED: url'; END IF;
END $$;

COMMIT;
\echo '--- COMMITTED. Read-back below ---'
\echo '--- A. count (want 30, max SRC-031)'
SELECT count(*) AS n_sources, max(source_id) AS max_id FROM sources;
\echo '--- B. the 8 new rows'
SELECT source_id, source_type, publisher, source_date, snapshot_date, title, url FROM sources WHERE source_id BETWEEN 'SRC-024' AND 'SRC-031' ORDER BY source_id;
\echo '--- C. all ids'
SELECT string_agg(source_id, ' ' ORDER BY source_id) AS ids FROM sources;
