# Security Specification — ANJO GABRIEL (Agendamentos em Nuvem)

## 1. Data Invariants
1. **Public Create, Private PII**: Qualquer visitante em qualquer navegador móvel ou desktop pode **apenas criar** (`create`) uma solicitação em `/visitRequests/{requestId}` com dados estritamente validados, `status == "Recebido"`, `adminNotes == ""`, `lgpdAccepted == true`, `visitorsCount` entre `1` e `10`, e timestamps do servidor (`request.time`).
2. **No Unauthorized PII Read/Write**: Leitura (`get`, `list`), atualização (`update`) e exclusão (`delete`) em `/visitRequests` são restritas exclusivamente a administradores com e-mail verificado (`request.auth.token.email_verified == true` e e-mail principal `suporte.chofermanaus@gmail.com` ou documento existente em `/admins/{request.auth.uid}`).
3. **Strict Schema & No Shadow Fields**: Nenhum campo extra além dos 14 campos declarados no blueprint é aceito em `create`, e `update` exige `affectedKeys().hasOnly(...)` + `isValidVisitRequest(incoming())`.
4. **Immutable Audit Fields**: `createdAt`, `protocol` e `lgpdAccepted` jamais podem ser alterados após a criação; `updatedAt` deve sempre ser `request.time`.
5. **Path Hardening**: Todos os IDs de documento (`requestId`, `adminUid`) obedecem `^[a-zA-Z0-9_\-]+$` com tamanho entre 1 e 128 caracteres.
6. **Least Privilege on `/admins`**: Apenas o administrador principal verificado pode listar, conceder ou revogar registros em `/admins/{adminUid}`; um usuário comum verificado pode apenas verificar seu próprio registro (`request.auth.uid == adminUid`).

## 2. The "Dirty Dozen" Payloads (All Must Return `PERMISSION_DENIED`)
1. **Anonymous Read/List PII**: `GET /visitRequests` or `GET /visitRequests/req-1` without auth.
2. **Non-Admin Authenticated PII Read**: `GET /visitRequests` signed in as `atacante@gmail.com` (`email_verified: true`).
3. **Email Spoofing (Unverified Admin)**: `GET /visitRequests` signed in as `suporte.chofermanaus@gmail.com` with `email_verified: false`.
4. **Shadow Field Injection on Create**: Public `CREATE /visitRequests/req-2` adding `"isAdmin": true` or `"ghostField": "x"`.
5. **Status Escalation on Public Create**: Public `CREATE /visitRequests/req-3` with `"status": "Confirmado"`.
6. **Admin Notes Injection on Public Create**: Public `CREATE /visitRequests/req-4` with `"adminNotes": "Aprovado pelo sistema"`.
7. **LGPD Bypass**: Public `CREATE /visitRequests/req-5` with `"lgpdAccepted": false`.
8. **Client Timestamp Forgery**: Public `CREATE /visitRequests/req-6` with hardcoded `"createdAt": "2020-01-01T00:00:00Z"` instead of `request.time`.
9. **Resource Exhaustion / Oversized Payload**: Public `CREATE /visitRequests/req-7` with `message` > 600 chars or `fullName` > 120 chars.
10. **Path ID Poisoning**: Public `CREATE /visitRequests/bad$id%20with!symbols` or ID > 128 chars.
11. **Value Poisoning on Update**: Admin `UPDATE /visitRequests/req-1` setting `"status": "Hackeado"` or `"adminNotes": 12345` or changing `"protocol"`.
12. **Self-Assigned Admin Escalation**: Regular verified user `CREATE /admins/{ownUid}` with own email.
