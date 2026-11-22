'use client';

import { useState } from 'react';
import { ProgramsDirectory } from '@/src/components/public/ProgramsDirectory';
import { VolunteerApplyModal } from '@/src/components/volunteer/VolunteerApplyModal';
import type { Program } from '@/src/types';

export function ProgramCatalogPage() {
  const [applying, setApplying] = useState<Program | null>(null);

  return (
    <>
      <ProgramsDirectory onOpenApply={setApplying} />
      <VolunteerApplyModal
        program={applying}
        isOpen={!!applying}
        onClose={() => setApplying(null)}
        onSuccess={(status) => {
          alert(
            status === 'sent'
              ? 'Pendaftaran tersimpan dan Gmail menerima email konfirmasi.'
              : status === 'unknown'
                ? 'Pendaftaran tersimpan, tetapi status email belum dapat dipastikan. Admin dapat memeriksa riwayat follow-up.'
                : 'Pendaftaran tersimpan, tetapi email konfirmasi gagal dikirim. Admin dapat menindaklanjuti melalui Follow-up Email.'
          );
          setApplying(null);
        }}
      />
    </>
  );
}
