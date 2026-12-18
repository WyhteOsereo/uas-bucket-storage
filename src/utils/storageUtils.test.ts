import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildStoragePath,
  collectFolderSubtreeLevels,
  computeDashboardMetrics,
  formatBytes,
  getFileCategory,
  getFolderBreadcrumbs,
  getFolderDeleteStats,
  MAX_FILE_SIZE_BYTES,
  searchFilesWithLocation,
  STANDARD_ACADEMIC_BUCKETS,
  validateAllowedFile,
  validateAndNormalizeRenamedFileName,
  validateBucketName,
  validateFolderName,
} from './storageUtils';
import type { BucketRecord, FileRecord, FolderRecord } from '../types/storage';

test('STANDARD_ACADEMIC_BUCKETS contains the 5 required academic buckets', () => {
  assert.equal(STANDARD_ACADEMIC_BUCKETS.length, 5);
  assert.deepEqual(
    STANDARD_ACADEMIC_BUCKETS.map((b) => b.name),
    [
      'bucket-akademik',
      'bucket-dosen',
      'bucket-materi',
      'bucket-administrasi',
      'bucket-arsip',
    ]
  );
});

test('validateBucketName enforces lowercase, numbers, and hyphens', () => {
  assert.equal(validateBucketName('bucket-akademik').valid, true);
  assert.equal(validateBucketName('lab-2026').valid, true);
  assert.equal(validateBucketName('  abc  ').normalized, 'abc');

  assert.equal(validateBucketName('').valid, false);
  assert.equal(validateBucketName('ab').valid, false);
  assert.equal(validateBucketName('Bucket-Akademik').valid, false);
  assert.equal(validateBucketName('bucket_akademik').valid, false);
  assert.equal(validateBucketName('bucket akademik').valid, false);
  assert.equal(validateBucketName('-bucket').valid, false);
  assert.equal(validateBucketName('bucket-').valid, false);
});

test('validateFolderName validates folder names safely', () => {
  assert.equal(validateFolderName('Data_Mahasiswa').valid, true);
  assert.equal(validateFolderName('Semester 1').valid, true);

  assert.equal(validateFolderName('   ').valid, false);
  assert.equal(validateFolderName('data/mahasiswa').valid, false);
  assert.equal(validateFolderName('..').valid, false);
});

test('validateAndNormalizeRenamedFileName preserves original extension if omitted', () => {
  const withoutExt = validateAndNormalizeRenamedFileName('Laporan_Revisi', 'laporan_lama.pdf');
  assert.equal(withoutExt.valid, true);
  assert.equal(withoutExt.normalized, 'Laporan_Revisi.pdf');

  const withSameExt = validateAndNormalizeRenamedFileName('Video Kuliah 1.MP4', 'rekaman.mp4');
  assert.equal(withSameExt.valid, true);
  assert.equal(withSameExt.normalized, 'Video Kuliah 1.MP4');

  const withDotInName = validateAndNormalizeRenamedFileName('Materi v1.2', 'materi.docx');
  assert.equal(withDotInName.valid, true);
  assert.equal(withDotInName.normalized, 'Materi v1.2.docx');

  assert.equal(validateAndNormalizeRenamedFileName('   ', 'file.pdf').valid, false);
  assert.equal(validateAndNormalizeRenamedFileName('.pdf', 'file.pdf').valid, false);
  assert.equal(validateAndNormalizeRenamedFileName('bad/name', 'file.pdf').valid, false);
});

test('validateAllowedFile accepts PDF, DOCX, XLSX, JPG/JPEG, MP4, WEBM, MOV within 50 MB and rejects others', () => {
  assert.equal(validateAllowedFile({ name: 'Silabus.PDF' }).valid, true);
  assert.equal(validateAllowedFile({ name: 'Laporan.docx' }).valid, true);
  assert.equal(validateAllowedFile({ name: 'Nilai.xlsx' }).valid, true);
  assert.equal(validateAllowedFile({ name: 'Foto.jpg' }).valid, true);
  assert.equal(validateAllowedFile({ name: 'Kartu.JPEG' }).valid, true);
  assert.equal(validateAllowedFile({ name: 'Kuliah.mp4', size: MAX_FILE_SIZE_BYTES }).valid, true);
  assert.equal(validateAllowedFile({ name: 'Rekaman.WEBM', size: 1024 }).valid, true);
  assert.equal(validateAllowedFile({ name: 'Demo.mov', size: 2048 }).valid, true);

  const tooLarge = validateAllowedFile({
    name: 'video_panjang.mp4',
    size: MAX_FILE_SIZE_BYTES + 1,
  });
  assert.equal(tooLarge.valid, false);
  assert.match(tooLarge.error ?? '', /50 MB/);

  assert.equal(validateAllowedFile({ name: 'catatan.txt' }).valid, false);
  assert.equal(validateAllowedFile({ name: 'banner.png' }).valid, false);
  assert.equal(validateAllowedFile({ name: 'arsip.zip' }).valid, false);
  assert.equal(validateAllowedFile({ name: 'video.avi' }).valid, false);
  assert.equal(validateAllowedFile({ name: 'noext' }).valid, false);
});

test('getFileCategory identifies video files cleanly', () => {
  assert.equal(getFileCategory('materi.mp4', ''), 'video');
  assert.equal(getFileCategory('materi.WEBM', 'video/webm'), 'video');
  assert.equal(getFileCategory('materi.mov', 'video/quicktime'), 'video');
});

test('formatBytes formats B, KB, and MB cleanly', () => {
  assert.equal(formatBytes(0), '0 B');
  assert.equal(formatBytes(512), '512 B');
  assert.equal(formatBytes(1024), '1 KB');
  assert.equal(formatBytes(1536), '1.5 KB');
  assert.equal(formatBytes(2 * 1024 * 1024), '2 MB');
  assert.equal(formatBytes(2.5 * 1024 * 1024), '2.5 MB');
});

test('buildStoragePath constructs expected campus-storage path', () => {
  assert.equal(
    buildStoragePath({
      bucketName: 'bucket-akademik',
      folderSegments: [],
      fileName: 'KRS Mahasiswa.pdf',
      timestamp: 1700000000000,
    }),
    'bucket-akademik/1700000000000-KRS_Mahasiswa.pdf'
  );

  assert.equal(
    buildStoragePath({
      bucketName: 'bucket-akademik',
      folderSegments: ['Data_Mahasiswa', '2026'],
      fileName: 'nilai.xlsx',
      timestamp: 1700000000000,
    }),
    'bucket-akademik/Data_Mahasiswa/2026/1700000000000-nilai.xlsx'
  );
});

test('getFolderBreadcrumbs and searchFilesWithLocation resolve hierarchy accurately', () => {
  const buckets: BucketRecord[] = [
    { id: 'b1', name: 'bucket-akademik', description: null, created_at: '2026-01-01T00:00:00Z' },
  ];
  const folders: FolderRecord[] = [
    { id: 'f1', bucket_id: 'b1', parent_id: null, name: 'Data_Mahasiswa', created_at: '2026-01-01T00:00:00Z' },
    { id: 'f2', bucket_id: 'b1', parent_id: 'f1', name: 'Angkatan_2026', created_at: '2026-01-01T00:00:00Z' },
  ];
  const files: FileRecord[] = [
    {
      id: 'file1',
      bucket_id: 'b1',
      folder_id: 'f2',
      name: 'Transkrip_Nilai.pdf',
      storage_path: 'bucket-akademik/Data_Mahasiswa/Angkatan_2026/1-Transkrip_Nilai.pdf',
      mime_type: 'application/pdf',
      size_bytes: 2048,
      public_url: 'https://example.com/1',
      created_at: '2026-01-01T00:00:00Z',
    },
    {
      id: 'file2',
      bucket_id: 'b1',
      folder_id: null,
      name: 'Panduan.docx',
      storage_path: 'bucket-akademik/2-Panduan.docx',
      mime_type: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      size_bytes: 4096,
      public_url: 'https://example.com/2',
      created_at: '2026-01-01T00:00:00Z',
    },
  ];

  const trail = getFolderBreadcrumbs('f2', folders);
  assert.deepEqual(
    trail.map((f) => f.name),
    ['Data_Mahasiswa', 'Angkatan_2026']
  );

  const searchResults = searchFilesWithLocation('transkrip', files, buckets, folders);
  assert.equal(searchResults.length, 1);
  assert.equal(searchResults[0].locationLabel, 'bucket-akademik / Data_Mahasiswa / Angkatan_2026');
  assert.equal(getFileCategory(files[0].name, files[0].mime_type), 'pdf');
});

test('collectFolderSubtreeLevels and getFolderDeleteStats collect nested folders and files', () => {
  const folders: Pick<FolderRecord, 'id' | 'parent_id'>[] = [
    { id: 'f1', parent_id: null },
    { id: 'f2', parent_id: 'f1' },
    { id: 'f3', parent_id: 'f2' },
    { id: 'f4', parent_id: null },
  ];
  const files: Pick<FileRecord, 'folder_id'>[] = [
    { folder_id: 'f1' },
    { folder_id: 'f3' },
    { folder_id: 'f4' },
    { folder_id: null },
  ];

  assert.deepEqual(collectFolderSubtreeLevels('f1', folders), [['f1'], ['f2'], ['f3']]);
  const stats = getFolderDeleteStats('f1', folders, files);
  assert.deepEqual(stats.folderIds, ['f1', 'f2', 'f3']);
  assert.equal(stats.subfolderCount, 2);
  assert.equal(stats.fileCount, 2);
});

test('computeDashboardMetrics calculates KPIs, bucket summaries, format distribution, and top 5 recent files', () => {
  const buckets: BucketRecord[] = [
    { id: 'b1', name: 'bucket-akademik', description: 'Akademik', created_at: '2026-01-01T00:00:00Z' },
    { id: 'b2', name: 'bucket-dosen', description: 'Dosen', created_at: '2026-01-02T00:00:00Z' },
  ];
  const folders: FolderRecord[] = [
    { id: 'f1', bucket_id: 'b1', parent_id: null, name: 'Data', created_at: '2026-01-01T00:00:00Z' },
  ];
  const files: FileRecord[] = [
    { id: '1', bucket_id: 'b1', folder_id: 'f1', name: 'a.pdf', storage_path: 'p1', mime_type: 'application/pdf', size_bytes: 1000, public_url: 'u1', created_at: '2026-01-01T01:00:00Z' },
    { id: '2', bucket_id: 'b1', folder_id: null, name: 'b.docx', storage_path: 'p2', mime_type: '', size_bytes: 2000, public_url: 'u2', created_at: '2026-01-01T02:00:00Z' },
    { id: '3', bucket_id: 'b2', folder_id: null, name: 'c.xlsx', storage_path: 'p3', mime_type: '', size_bytes: 3000, public_url: 'u3', created_at: '2026-01-01T03:00:00Z' },
    { id: '4', bucket_id: 'b2', folder_id: null, name: 'd.jpeg', storage_path: 'p4', mime_type: 'image/jpeg', size_bytes: 4000, public_url: 'u4', created_at: '2026-01-01T04:00:00Z' },
    { id: '5', bucket_id: 'b1', folder_id: null, name: 'e.pdf', storage_path: 'p5', mime_type: 'application/pdf', size_bytes: 500, public_url: 'u5', created_at: '2026-01-01T05:00:00Z' },
    { id: '6', bucket_id: 'b2', folder_id: null, name: 'f.jpg', storage_path: 'p6', mime_type: 'image/jpeg', size_bytes: 500, public_url: 'u6', created_at: '2026-01-01T06:00:00Z' },
    { id: '7', bucket_id: 'b2', folder_id: null, name: 'g.mp4', storage_path: 'p7', mime_type: 'video/mp4', size_bytes: 1500, public_url: 'u7', created_at: '2026-01-01T07:00:00Z' },
  ];

  const metrics = computeDashboardMetrics(buckets, folders, files);
  assert.equal(metrics.totalBuckets, 2);
  assert.equal(metrics.totalFolders, 1);
  assert.equal(metrics.totalFiles, 7);
  assert.equal(metrics.totalBytes, 12500);

  assert.equal(metrics.bucketSummaries[0].folderCount, 1);
  assert.equal(metrics.bucketSummaries[0].fileCount, 3);
  assert.equal(metrics.bucketSummaries[0].totalBytes, 3500);
  assert.equal(metrics.bucketSummaries[1].fileCount, 4);
  assert.equal(metrics.bucketSummaries[1].totalBytes, 9000);

  assert.deepEqual(
    metrics.formatDistribution.map((item) => ({ label: item.label, count: item.count })),
    [
      { label: 'PDF', count: 2 },
      { label: 'DOCX', count: 1 },
      { label: 'XLSX', count: 1 },
      { label: 'JPG', count: 2 },
      { label: 'VIDEO', count: 1 },
    ]
  );

  assert.equal(metrics.recentFiles.length, 5);
  assert.deepEqual(
    metrics.recentFiles.map((r) => r.file.id),
    ['7', '6', '5', '4', '3']
  );
});
