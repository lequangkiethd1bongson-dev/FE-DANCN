/**
 * Service quy trình nghiệp vụ L/C gọi trực tiếp Backend REST API (BE-DANCN).
 */

import { apiDownloadBlob, apiFetch } from './api-client.js';

export async function listApplications(
  { keyword = '', statusId = 'ALL', lcTypeId = 'ALL', assigneeId = 'ALL', fromDate = '', toDate = '', page = 1, size = 20 } = {},
  options = {}
) {
  return apiFetch('/lc-applications', {
    query: { keyword, statusId, lcTypeId, assigneeId, fromDate, toDate, page, size },
    simulateMode: options.simulateMode,
  });
}

export async function getApplicationDetail(requestId, _params = {}, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}`, {
    method: 'GET',
    simulateMode: options.simulateMode,
  });
}

export async function getApplicationHistory(requestId, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/history`, {
    method: 'GET',
    simulateMode: options.simulateMode,
  });
}

export async function receiveApplication(requestId, employeeId, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/receive`, {
    method: 'POST',
    body: { employeeId },
    simulateMode: options.simulateMode,
  });
}

export async function updateDocumentCheck(documentId, { checkStatus, checkResult, note }, _params = {}, options = {}) {
  return apiFetch(`/documents/${encodeURIComponent(documentId)}/check-result`, {
    method: 'PATCH',
    body: { checkStatus, checkResult, note },
    simulateMode: options.simulateMode,
  });
}

export async function createSupplementRequest(requestId, { content, dueDate }, _params = {}, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/supplement-requests`, {
    method: 'POST',
    body: { content, dueDate },
    simulateMode: options.simulateMode,
  });
}

export async function completeDocumentCheck(requestId, { conclusion, note = '' }, _params = {}, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/complete-document-check`, {
    method: 'POST',
    body: { conclusion, note },
    simulateMode: options.simulateMode,
  });
}

export async function getOpeningConditions(requestId, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/opening-conditions`, {
    method: 'GET',
    simulateMode: options.simulateMode,
  });
}

export async function saveCollateralAssessment(
  requestId,
  { conclusion, assessmentNote, assessedAt },
  _params = {},
  options = {}
) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/collateral-assessment`, {
    method: 'POST',
    body: { conclusion, assessmentNote, assessedAt },
    simulateMode: options.simulateMode,
  });
}

export async function saveConditionCheck(requestId, input, _params = {}, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/condition-check`, {
    method: 'POST',
    body: input,
    simulateMode: options.simulateMode,
  });
}

export async function submitProposal(requestId, { opinion }, _params = {}, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/proposals`, {
    method: 'POST',
    body: { opinion },
    simulateMode: options.simulateMode,
  });
}

export async function decideApproval(requestId, { decision, opinion, rejectionReason }, _params = {}, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/approvals`, {
    method: 'POST',
    body: { decision, opinion, rejectionReason },
    simulateMode: options.simulateMode,
  });
}

export async function getPaymentRecords(requestId, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/payments`, {
    method: 'GET',
    simulateMode: options.simulateMode,
  });
}

export async function createDeposit(requestId, input, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/deposits`, {
    method: 'POST',
    body: input,
    simulateMode: options.simulateMode,
  });
}

export async function updateDeposit(depositId, { status, paidAt, note }, options = {}) {
  return apiFetch(`/deposits/${encodeURIComponent(depositId)}`, {
    method: 'PATCH',
    body: { status, paidAt, note },
    simulateMode: options.simulateMode,
  });
}

export async function createFee(requestId, input, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/fees`, {
    method: 'POST',
    body: input,
    simulateMode: options.simulateMode,
  });
}

export async function updateFee(feeId, { status, collectedAt, note }, options = {}) {
  return apiFetch(`/fees/${encodeURIComponent(feeId)}`, {
    method: 'PATCH',
    body: { status, collectedAt, note },
    simulateMode: options.simulateMode,
  });
}

export async function getLetterDraft(requestId, options = {}) {
  const res = await apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/letter-of-credit/draft-data`, {
    method: 'GET',
    simulateMode: options.simulateMode,
  });
  return res.data;
}

export async function validateAndSaveLetterDraft(requestId, draftInput, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/letter-of-credit/validate-draft`, {
    method: 'POST',
    body: draftInput,
    simulateMode: options.simulateMode,
  });
}

export async function getIssuanceReadiness(requestId, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/issuance-readiness`, {
    method: 'GET',
    simulateMode: options.simulateMode,
  });
}

export async function issueLetterOfCredit(requestId, { confirm }, _params = {}, options = {}) {
  return apiFetch(`/lc-applications/${encodeURIComponent(requestId)}/issue`, {
    method: 'POST',
    body: { confirm },
    simulateMode: options.simulateMode,
  });
}

export async function downloadLetterOfCreditPdf(requestId) {
  return apiDownloadBlob(`/lc-applications/${encodeURIComponent(requestId)}/letter-of-credit/pdf`);
}
