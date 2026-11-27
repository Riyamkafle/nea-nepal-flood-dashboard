\echo '--- PREVIEW ONLY: nothing is written to sources ---'
CREATE TEMP TABLE proposed (
  source_id varchar(20), title text, publisher varchar(100), url text,
  source_type varchar(10), source_date date, snapshot_date date);
INSERT INTO proposed VALUES
('SRC-024','Report on the estimated cost to restore the financial sector affected by the Rasuwa flood, attributed to the National Planning Commission (preliminary estimate); dated 22 Kartik as shown in the excerpt - search excerpt only, full page not read, unverified','OnlineKhabar (Nepali)','https://www.onlinekhabar.com/2026/11/2054063/it-will-cost-rs-65-billion-to-restore-the-financial-sector-affected-by-the-rasuwa-flood','Secondary',NULL,NULL),
('SRC-025','Report on Rasuwa flood damage and reconstruction needs, attributed to National Planning Commission preliminary details - search excerpt only, full page not read, unverified','OnlineKhabar (Nepali)','https://www.onlinekhabar.com/2026/11/2053002/rasuwa-flood-500-million-rupees-damage-to-economy-700-million-rupees-needed-for-reconstruction','Secondary',NULL,NULL),
('SRC-026','Report repeating the reconstruction and recovery total attributed to the National Planning Commission (8 Nov 2026) - search excerpt only, full page not read, unverified','Arthikpati','https://www.arthikpati.com/content/2026/11/08/150948','Secondary',DATE '2026-11-08',NULL),
('SRC-027','Report on Rasuwa flood reconstruction cost (RDNA headline figures) - search excerpt only, full page not read, unverified','OnlineKhabar English','https://english.onlinekhabar.com/nepal-rebuild-rasuwa-floods.html','Secondary',NULL,NULL),
('SRC-028','Report on Nepal post-flood reconstruction cost (RDNA headline figures) - search excerpt only, full page not read, unverified','Sentinel Assam','https://sentinelassam.com/more-news/international/nepals-post-flood-rebuild-to-cost-npr-723-billion-as-damage-to-infrastructure-energy-sector-laid-bare','Secondary',NULL,NULL),
('SRC-029','Report on Rasuwa flood reconstruction cost (RDNA headline figures) - search excerpt only, full page not read, unverified','Meroauto','https://en.meroauto.com/nepal-pegs-rasuwa-flood-reconstruction-cost-at-rs-723-billion/','Secondary',NULL,NULL),
('SRC-030','Report on reconstruction funding required after the flood (RDNA headline figures) - search excerpt only, full page not read, unverified','Ratopati','https://english.ratopati.com/story/80208/477-billion-us-dollars-required-for-post-flood-reconstruction-authority','Secondary',NULL,NULL),
('SRC-031','Rasuwa flood disaster report, PDF (file name dated 20260826); cites OCHA; PDNA under way - search excerpt only, full page not read, unverified','ADRC','https://adrc.asia/publications/disaster_report/pdf/2026/ADRC_FL_NPL_Rasuwa_20260826_EN.pdf','Secondary',NULL,NULL);

\echo '--- 1. the 8 proposed rows'
SELECT source_id, source_type, publisher, source_date, snapshot_date, title, url FROM proposed ORDER BY source_id;

\echo '--- 2. checks (want every line PASS)'
SELECT 'rows proposed = 8' AS chk, CASE WHEN (SELECT count(*) FROM proposed)=8 THEN 'PASS' ELSE 'FAIL' END AS result
UNION ALL SELECT 'current sources = 22', CASE WHEN (SELECT count(*) FROM sources)=22 THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'none of the 8 IDs exist in sources', CASE WHEN (SELECT count(*) FROM sources s JOIN proposed p USING (source_id))=0 THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'IDs are unique', CASE WHEN (SELECT count(DISTINCT source_id) FROM proposed)=8 THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'all Secondary', CASE WHEN (SELECT count(*) FROM proposed WHERE source_type<>'Secondary')=0 THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'snapshot_date empty on all', CASE WHEN (SELECT count(*) FROM proposed WHERE snapshot_date IS NOT NULL)=0 THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'only SRC-026 has source_date 2026-11-08', CASE WHEN (SELECT count(*) FROM proposed WHERE source_date IS NOT NULL)=1 AND (SELECT count(*) FROM proposed WHERE source_id='SRC-026' AND source_date=DATE '2026-11-08')=1 THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'every title ends with the required suffix', CASE WHEN (SELECT count(*) FROM proposed WHERE title NOT LIKE '%search excerpt only, full page not read, unverified')=0 THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'every URL starts with https://', CASE WHEN (SELECT count(*) FROM proposed WHERE url NOT LIKE 'https://%')=0 THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'no URL already used in sources', CASE WHEN (SELECT count(*) FROM sources s JOIN proposed p ON s.url=p.url)=0 THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'publisher within 100 chars', CASE WHEN (SELECT count(*) FROM proposed WHERE length(publisher)>100)=0 THEN 'PASS' ELSE 'FAIL' END
UNION ALL SELECT 'count after insert would be 30', CASE WHEN (SELECT count(*) FROM sources)+(SELECT count(*) FROM proposed)=30 THEN 'PASS' ELSE 'FAIL' END;

\echo '--- 3. sources unchanged by this preview (want 22, max SRC-022)'
SELECT count(*) AS n_sources, max(source_id) AS max_id FROM sources;
