/** Example payloads for Webhook Inspector. Shapes follow each provider's docs, simplified; every id is fake. */

export const WEBHOOK_SAMPLES: { key: string; label: string; body: unknown }[] = [
  {
    key: "wa-text",
    label: "WhatsApp: pesan teks",
    body: {
      object: "whatsapp_business_account",
      entry: [
        {
          id: "100000000000001",
          changes: [
            {
              value: {
                messaging_product: "whatsapp",
                metadata: { display_phone_number: "6281200000000", phone_number_id: "200000000000002" },
                contacts: [{ profile: { name: "Budi" }, wa_id: "6281311112222" }],
                messages: [{ from: "6281311112222", id: "wamid.CONTOH1234567890", timestamp: "1765861200", text: { body: "Halo, kopi susu masih ada?" }, type: "text" }],
              },
              field: "messages",
            },
          ],
        },
      ],
    },
  },
  {
    key: "wa-button",
    label: "WhatsApp: klik tombol",
    body: {
      object: "whatsapp_business_account",
      entry: [
        {
          id: "100000000000001",
          changes: [
            {
              value: {
                messaging_product: "whatsapp",
                metadata: { display_phone_number: "6281200000000", phone_number_id: "200000000000002" },
                contacts: [{ profile: { name: "Sari" }, wa_id: "6285733334444" }],
                messages: [
                  {
                    from: "6285733334444",
                    id: "wamid.CONTOH0987654321",
                    timestamp: "1765861500",
                    type: "interactive",
                    interactive: { type: "button_reply", button_reply: { id: "konfirmasi_ya", title: "Ya, jadi pesan" } },
                    context: { from: "6281200000000", id: "wamid.CONTOHBALASAN" },
                  },
                ],
              },
              field: "messages",
            },
          ],
        },
      ],
    },
  },
  {
    key: "wa-status",
    label: "WhatsApp: status dibaca",
    body: {
      object: "whatsapp_business_account",
      entry: [
        {
          id: "100000000000001",
          changes: [
            {
              value: {
                messaging_product: "whatsapp",
                metadata: { display_phone_number: "6281200000000", phone_number_id: "200000000000002" },
                statuses: [{ id: "wamid.CONTOH1234567890", status: "read", timestamp: "1765861800", recipient_id: "6281311112222" }],
              },
              field: "messages",
            },
          ],
        },
      ],
    },
  },
  {
    key: "leadgen",
    label: "Meta Lead Ads",
    body: {
      object: "page",
      entry: [
        {
          id: "300000000000003",
          time: 1765862000,
          changes: [
            {
              field: "leadgen",
              value: { ad_id: "400000000000004", form_id: "500000000000005", leadgen_id: "600000000000006", created_time: 1765862000, page_id: "300000000000003", adgroup_id: "400000000000004" },
            },
          ],
        },
      ],
    },
  },
  {
    key: "midtrans",
    label: "Midtrans: pembayaran",
    body: {
      transaction_time: "2026-12-16 10:15:00",
      transaction_status: "settlement",
      transaction_id: "a1b2c3d4-0000-4000-8000-000000000000",
      status_message: "midtrans payment notification",
      status_code: "200",
      signature_key: "contoh-signature-bukan-asli",
      settlement_time: "2026-12-16 10:16:30",
      payment_type: "bank_transfer",
      order_id: "INV-2026-0042",
      merchant_id: "M000000",
      gross_amount: "150000.00",
      fraud_status: "accept",
      currency: "IDR",
      va_numbers: [{ va_number: "12345678901", bank: "bca" }],
    },
  },
  {
    key: "github",
    label: "GitHub: push",
    body: {
      ref: "refs/heads/main",
      before: "1111111111111111111111111111111111111111",
      after: "2222222222222222222222222222222222222222",
      repository: { id: 1, name: "toko-online", full_name: "contoh/toko-online", private: true },
      pusher: { name: "contoh", email: "contoh@example.com" },
      commits: [{ id: "2222222222222222222222222222222222222222", message: "fix: hitung ongkir", timestamp: "2026-12-16T10:20:00+07:00", author: { name: "Contoh" } }],
      head_commit: { id: "2222222222222222222222222222222222222222", message: "fix: hitung ongkir", timestamp: "2026-12-16T10:20:00+07:00", author: { name: "Contoh" } },
    },
  },
];
