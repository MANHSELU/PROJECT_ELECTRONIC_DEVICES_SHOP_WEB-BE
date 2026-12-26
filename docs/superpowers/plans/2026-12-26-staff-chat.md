# Staff Chat Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Internal 1-1 chat and group chat for admin, sale and technician.

**Architecture:** Three new tables (`chat_room`, `chat_member`, `chat_message`), a `ChatService`, a controller at `/api/admin/chat`, and an "Nội bộ" tab on the messages page that polls.

**Tech Stack:** Spring Boot 3.5.5, Java 17, JUnit + H2, React 18, TypeScript.

**Spec:** `docs/superpowers/specs/2026-12-26-staff-chat-design.md`

## Global Constraints
- Junior-level code, no comments, Vietnamese messages. Error codes from 32000. Message 1–1000 chars, group name 2–100, 2–50 members.

## Review Focus
- A staff member outside a room gets 403 on read and send.
- A customer account gets 403 on every chat endpoint.
- Opening a 1-1 chat twice from either side returns the same room.
- Unread count drops to 0 after opening and does not count my own messages.
- The creator cannot leave or be removed.

### Task 1: Backend
**Files:** `Model/{ChatRoom,ChatMember,ChatMessage}.java`, `Repository/chat/*`, `Interface/ChatService.java`, `Services/chat/ChatServiceImpl.java`, `Controller/admin/StaffChatController.java`, DTOs, `ErrorCode`.
- [ ] Write `StaffChatApiTest`, see it fail, implement, run all tests. Commit `feat(chat): add staff direct and group chat`.

### Task 2: Frontend
**Files:** `api/staffChat.ts`, `types/staffChat.ts`, `components/admin/chat/*`, `pages/admin/AdminMessagesPage.tsx`, menu, route, unread badge.
- [ ] Tab "Nội bộ", create chat and group dialogs, member management, unread badge. `npm run build`. Commit `feat(ui): add staff chat tab`.
