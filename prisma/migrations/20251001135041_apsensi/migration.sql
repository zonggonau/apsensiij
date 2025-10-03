-- CreateTable
CREATE TABLE "public"."Instansi" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "kode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Instansi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Karyawan" (
    "id" TEXT NOT NULL,
    "fingerId" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "nip" TEXT NOT NULL,
    "instansiId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Karyawan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."MesinFingerprint" (
    "id" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "sn" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "lokasi" TEXT,
    "url" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "MesinFingerprint_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."Absensi" (
    "id" TEXT NOT NULL,
    "karyawanId" TEXT NOT NULL,
    "fingerId" TEXT NOT NULL,
    "mesinId" TEXT,
    "waktu" TIMESTAMP(3) NOT NULL,
    "status" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Absensi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."User" (
    "id" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."PengaturanJam" (
    "id" TEXT NOT NULL,
    "kategori" TEXT NOT NULL,
    "jamMulai" TEXT NOT NULL,
    "jamSelesai" TEXT NOT NULL,
    "keterangan" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PengaturanJam_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "public"."HariLibur" (
    "id" TEXT NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL,
    "nama" TEXT NOT NULL,
    "tipe" TEXT NOT NULL,
    "keterangan" TEXT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "HariLibur_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Instansi_nama_key" ON "public"."Instansi"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "Instansi_kode_key" ON "public"."Instansi"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "Karyawan_fingerId_key" ON "public"."Karyawan"("fingerId");

-- CreateIndex
CREATE UNIQUE INDEX "Karyawan_nip_key" ON "public"."Karyawan"("nip");

-- CreateIndex
CREATE UNIQUE INDEX "MesinFingerprint_sn_key" ON "public"."MesinFingerprint"("sn");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "public"."User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "HariLibur_tanggal_tipe_key" ON "public"."HariLibur"("tanggal", "tipe");

-- AddForeignKey
ALTER TABLE "public"."Karyawan" ADD CONSTRAINT "Karyawan_instansiId_fkey" FOREIGN KEY ("instansiId") REFERENCES "public"."Instansi"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Absensi" ADD CONSTRAINT "Absensi_karyawanId_fkey" FOREIGN KEY ("karyawanId") REFERENCES "public"."Karyawan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "public"."Absensi" ADD CONSTRAINT "Absensi_mesinId_fkey" FOREIGN KEY ("mesinId") REFERENCES "public"."MesinFingerprint"("id") ON DELETE SET NULL ON UPDATE CASCADE;
