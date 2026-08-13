import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  CheckCircle2,
  XCircle,
  ShieldCheck,
} from 'lucide-react'

import {
  getAudit,
  getTransactions,
  verifyBlockchainAudit,
} from '../api/client'


// --------------------------------------------------
// CANONICAL JSON
// --------------------------------------------------

function canonicalJson(value) {
  return JSON.stringify(value)
}


// --------------------------------------------------
// SHA-256
// --------------------------------------------------

async function sha256(text) {
  const encoder = new TextEncoder()
  const data = encoder.encode(text)

  const hashBuffer = await crypto.subtle.digest(
    'SHA-256',
    data
  )

  return Array.from(new Uint8Array(hashBuffer))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('')
}


// --------------------------------------------------
// VERIFICATION PAGE
// --------------------------------------------------

export default function Verification() {

  // Supports both:
  //
  // /verification
  //
  // /verification/:requestId

  const { requestId: routeRequestId } = useParams()


  // ------------------------------------------------
  // STATE
  // ------------------------------------------------

  const [audit, setAudit] = useState(null)

  const [blockchainVerification, setBlockchainVerification] =
    useState(null)

  const [input, setInput] = useState('')

  const [currentHash, setCurrentHash] = useState('')

  const [checked, setChecked] = useState(false)

  const [loading, setLoading] = useState(true)

  const [error, setError] = useState('')


  // ------------------------------------------------
  // LOAD VERIFICATION DATA
  // ------------------------------------------------

  useEffect(() => {

    async function loadVerificationData() {

      try {

        setLoading(true)
        setError('')

        setAudit(null)
        setBlockchainVerification(null)
        setCurrentHash('')
        setChecked(false)


        // ------------------------------------------
        // DETERMINE REQUEST ID
        // ------------------------------------------

        let requestId = routeRequestId


        // If the user opened:
        //
        // /verification
        //
        // there is no requestId.
        //
        // In that case, get the real transactions
        // and select the newest one.

        if (!requestId) {

          const transactionsResponse =
            await getTransactions()


          if (
            !transactionsResponse?.success ||
            !Array.isArray(
              transactionsResponse.transactions
            ) ||
            transactionsResponse.transactions.length === 0
          ) {
            throw new Error(
              'No audit records available for verification'
            )
          }


          const sortedTransactions = [
            ...transactionsResponse.transactions,
          ].sort(
            (a, b) =>
              new Date(b.timestamp).getTime() -
              new Date(a.timestamp).getTime()
          )


          requestId =
            sortedTransactions[0].requestId
        }


        // ------------------------------------------
        // GET REAL AUDIT RECORD
        // ------------------------------------------

        const auditResponse =
          await getAudit(requestId)


        if (
          !auditResponse?.success ||
          !auditResponse?.audit
        ) {
          throw new Error(
            'Audit record not found'
          )
        }


        const auditData =
          auditResponse.audit


        setAudit(auditData)


        // ------------------------------------------
        // VERIFY BLOCKCHAIN AUDIT
        // ------------------------------------------

        if (auditData.auditTxId) {

          const blockchainResponse =
            await verifyBlockchainAudit(
              auditData.auditTxId
            )


          setBlockchainVerification(
            blockchainResponse
          )

        } else {

          setBlockchainVerification(null)

        }


        // ------------------------------------------
        // ORIGINAL PAYLOAD
        // ------------------------------------------
        //
        // IMPORTANT:
        // This must match the exact response
        // object that the backend hashed.
        //

        const originalPayload = {

          message:
            'TrustLedger protected API response',

          requestId:
            auditData.requestId,

          decision:
            auditData.decision,

          reason:
            auditData.reason,

          riskScore:
            auditData.riskScore,

          confidence:
            auditData.confidence,

          timestamp:
            auditData.timestamp,
        }


        // Pretty JSON is shown to the user.
        //
        // During verification we parse it and
        // convert it back to canonical compact JSON.

        setInput(
          JSON.stringify(
            originalPayload,
            null,
            2
          )
        )


      } catch (err) {

        console.error(
          'Verification loading failed:',
          err
        )


        setError(
          err?.response?.data?.detail ||
          err?.message ||
          'Unable to load verification data'
        )

      } finally {

        setLoading(false)

      }

    }


    // Always load.
    //
    // If routeRequestId exists:
    // use that exact transaction.
    //
    // If it does not exist:
    // load the newest real transaction.

    loadVerificationData()

  }, [routeRequestId])


  // ------------------------------------------------
  // VERIFY RESPONSE
  // ------------------------------------------------

  async function verifyResponse() {

    if (!audit) {
      return
    }


    try {

      setChecked(false)


      let parsedPayload


      // ------------------------------------------
      // PARSE JSON
      // ------------------------------------------

      try {

        parsedPayload =
          JSON.parse(input)

      } catch {

        setCurrentHash('')
        setChecked(true)

        return
      }


      // ------------------------------------------
      // CANONICAL JSON
      // ------------------------------------------
      //
      // Formatting/spacing does not matter.
      //
      // Actual value changes do matter.
      //

      const canonicalPayload =
        canonicalJson(parsedPayload)


      // ------------------------------------------
      // CALCULATE SHA-256
      // ------------------------------------------

      const hash =
        await sha256(
          canonicalPayload
        )


      setCurrentHash(hash)

      setChecked(true)


    } catch (err) {

      console.error(
        'Verification failed:',
        err
      )

    }

  }


  // ------------------------------------------------
  // RESET PAYLOAD
  // ------------------------------------------------

  function resetPayload() {

    if (!audit) {
      return
    }


    const originalPayload = {

      message:
        'TrustLedger protected API response',

      requestId:
        audit.requestId,

      decision:
        audit.decision,

      reason:
        audit.reason,

      riskScore:
        audit.riskScore,

      confidence:
        audit.confidence,

      timestamp:
        audit.timestamp,
    }


    setInput(
      JSON.stringify(
        originalPayload,
        null,
        2
      )
    )


    setCurrentHash('')

    setChecked(false)

  }


  // ------------------------------------------------
  // LOADING STATE
  // ------------------------------------------------

  if (loading) {

    return (
      <div className="min-h-screen p-6">

        <div className="card p-8 text-center">

          <ShieldCheck
            size={32}
            className="mx-auto mb-4"
          />

          <p className="text-white">
            Loading blockchain verification...
          </p>

        </div>

      </div>
    )

  }


  // ------------------------------------------------
  // ERROR STATE
  // ------------------------------------------------

  if (error || !audit) {

    return (
      <div className="min-h-screen p-6">

        <div className="card p-8 text-center">

          <XCircle
            size={32}
            className="mx-auto mb-4 text-[var(--color-danger)]"
          />

          <h2 className="text-lg font-semibold text-white mb-2">
            Verification data unavailable
          </h2>

          <p className="text-sm text-[var(--color-text-soft)] mb-5">
            {error || 'Audit record not found'}
          </p>

          <Link
            to="/transactions"
            className="inline-block px-5 py-2.5 rounded-lg bg-[var(--color-accent)] text-white"
          >
            Back to transactions
          </Link>

        </div>

      </div>
    )

  }


  // ------------------------------------------------
  // VERIFICATION RESULTS
  // ------------------------------------------------

  const hashMatches =
    currentHash === audit.responseHash


  const blockchainVerified =
    blockchainVerification?.verified === true


  // ------------------------------------------------
  // UI
  // ------------------------------------------------

  return (

    <div className="min-h-screen">

      <div className="p-5 lg:p-7">


        {/* ======================================== */}
        {/* HEADER */}
        {/* ======================================== */}

        <div className="mb-5">

          <h1 className="font-display text-xl font-semibold text-white">
            Verification
          </h1>

          <p className="text-sm text-[var(--color-text-faint)]">
            Verify API responses against blockchain proofs
          </p>

        </div>


        {/* ======================================== */}
        {/* ANCHORED REQUEST */}
        {/* ======================================== */}

        <div className="card p-5 mb-5">

          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">

            <div>

              <p className="text-xs text-[var(--color-text-faint)] uppercase tracking-wide mb-1">
                Anchored request
              </p>

              <Link
                to={`/transactions/${audit.requestId}`}
                className="font-mono text-sm text-[var(--color-accent-2)] hover:underline"
              >
                {audit.requestId}
              </Link>

            </div>


            <div
              className={`px-3 py-2 rounded-lg text-sm font-medium ${
                blockchainVerified
                  ? 'bg-[var(--color-success-soft)] text-[var(--color-success)]'
                  : 'bg-[var(--color-danger-soft)] text-[var(--color-danger)]'
              }`}
            >

              {blockchainVerified
                ? '✓ Blockchain Verified'
                : '✕ Blockchain Unverified'}

            </div>

          </div>


          <div className="grid md:grid-cols-2 gap-5 mt-5">


            {/* Decision */}

            <div>

              <p className="text-xs text-[var(--color-text-faint)]">
                Decision
              </p>

              <p className="text-sm text-white mt-1 font-medium">
                {audit.decision}
              </p>

            </div>


            {/* Risk */}

            <div>

              <p className="text-xs text-[var(--color-text-faint)]">
                Risk score
              </p>

              <p className="text-sm text-white mt-1 font-medium">
                {audit.riskScore}/100
              </p>

            </div>


            {/* Payment TX */}

            <div>

              <p className="text-xs text-[var(--color-text-faint)]">
                Payment transaction
              </p>

              <p className="text-xs text-[var(--color-accent-2)] font-mono break-all mt-1">
                {audit.paymentTxId || '-'}
              </p>

            </div>


            {/* Audit TX */}

            <div>

              <p className="text-xs text-[var(--color-text-faint)]">
                Blockchain audit transaction
              </p>

              <p className="text-xs text-[var(--color-accent-2)] font-mono break-all mt-1">
                {audit.auditTxId || '-'}
              </p>

            </div>

          </div>

        </div>


        {/* ======================================== */}
        {/* PAYLOAD */}
        {/* ======================================== */}

        <div className="card p-5 mb-5">

          <h3 className="font-display font-semibold text-white mb-2">
            API response payload
          </h3>

          <p className="text-xs text-[var(--color-text-soft)] mb-3">
            This is the response that was hashed before being anchored on Algorand.
          </p>


          <textarea
            value={input}
            onChange={(e) => {

              setInput(e.target.value)
              setChecked(false)

            }}
            rows={12}
            spellCheck={false}
            className="w-full font-mono text-sm bg-[var(--color-surface-2)] border border-[var(--color-border)] rounded-lg p-3 text-white outline-none focus:border-[var(--color-accent)] resize-none"
          />


          <div className="flex gap-2 mt-3">

            <button
              onClick={verifyResponse}
              className="flex-1 py-2.5 rounded-lg bg-[var(--color-accent)] hover:bg-[#3d5ce0] text-white text-sm font-medium transition-colors"
            >
              Verify response
            </button>


            <button
              onClick={resetPayload}
              className="px-5 py-2.5 rounded-lg border border-[var(--color-border)] text-[var(--color-text-soft)] hover:text-white hover:bg-[var(--color-raised)] text-sm font-medium"
            >
              Reset
            </button>

          </div>


          <p className="text-[11px] text-[var(--color-text-faint)] mt-2">
            Try changing <b>riskScore</b> from {audit.riskScore} to 90 or changing the decision. The fingerprint will no longer match.
          </p>

        </div>


        {/* ======================================== */}
        {/* RESULT */}
        {/* ======================================== */}

        <div className="card p-5 mb-5">

          <h3 className="font-display font-semibold text-white mb-4">
            Verification result
          </h3>


          {!checked ? (

            <div className="flex flex-col items-center justify-center text-center py-12 text-[var(--color-text-faint)]">

              <ShieldCheck
                size={32}
                className="mb-3 opacity-50"
              />

              <p className="text-sm">
                Submit the payload to compare its fingerprint against the anchored proof.
              </p>

            </div>

          ) : (

            <div className="space-y-4">


              {/* AUTHENTIC / TAMPERED */}

              <div
                className={`rounded-lg p-4 flex items-center gap-3 border ${
                  hashMatches
                    ? 'border-[var(--color-success)]/30 bg-[var(--color-success-soft)]'
                    : 'border-[var(--color-danger)]/30 bg-[var(--color-danger-soft)]'
                }`}
              >

                {hashMatches ? (

                  <CheckCircle2
                    size={22}
                    className="text-[var(--color-success)] shrink-0"
                  />

                ) : (

                  <XCircle
                    size={22}
                    className="text-[var(--color-danger)] shrink-0"
                  />

                )}


                <div>

                  <p
                    className={`text-sm font-semibold ${
                      hashMatches
                        ? 'text-[var(--color-success)]'
                        : 'text-[var(--color-danger)]'
                    }`}
                  >

                    {hashMatches
                      ? 'Response authentic'
                      : 'Response tampered'}

                  </p>


                  <p className="text-xs text-[var(--color-text-soft)]">

                    {hashMatches
                      ? 'SHA-256 hash matches the anchored proof.'
                      : 'Hash mismatch detected against the anchored blockchain proof.'}

                  </p>

                </div>

              </div>


              {/* HASHES */}

              <div className="space-y-2 text-xs font-mono">


                <div className="p-3 rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)]">

                  <p className="text-[var(--color-text-faint)] mb-1 font-sans">
                    Current hash
                  </p>

                  <p className="break-all text-white">
                    {currentHash}
                  </p>

                </div>


                <div className="p-3 rounded-lg bg-[var(--color-surface-2)] border border-[var(--color-border)]">

                  <p className="text-[var(--color-text-faint)] mb-1 font-sans">
                    Stored on-chain hash
                  </p>

                  <p className="break-all text-white">
                    {audit.responseHash}
                  </p>

                </div>

              </div>


              {/* STATUS */}

              <div className="pt-3 border-t border-[var(--color-border)]">

                <p className="text-xs text-[var(--color-text-faint)] mb-1">
                  Verification status
                </p>

                <p
                  className={`text-sm font-medium ${
                    hashMatches
                      ? 'text-[var(--color-success)]'
                      : 'text-[var(--color-danger)]'
                  }`}
                >

                  {hashMatches
                    ? 'Verified — response matches anchored proof'
                    : 'Unverified — response has been modified'}

                </p>

              </div>

            </div>

          )}

        </div>


        {/* ======================================== */}
        {/* BLOCKCHAIN PROOF */}
        {/* ======================================== */}

        <div className="card p-5">

          <h3 className="font-display font-semibold text-white mb-4">
            Blockchain proof
          </h3>


          <div className="grid md:grid-cols-3 gap-5">


            {/* Audit transaction */}

            <div>

              <p className="text-xs text-[var(--color-text-faint)] mb-1">
                Audit transaction
              </p>

              <p className="font-mono text-xs text-[var(--color-accent-2)] break-all">
                {audit.auditTxId || '-'}
              </p>

            </div>


            {/* Verification status */}

            <div>

              <p className="text-xs text-[var(--color-text-faint)] mb-1">
                Verification status
              </p>

              <p
                className={`text-sm font-medium ${
                  blockchainVerified
                    ? 'text-[var(--color-success)]'
                    : 'text-[var(--color-danger)]'
                }`}
              >

                {blockchainVerified
                  ? 'Verified on Algorand'
                  : 'Not verified'}

              </p>

            </div>


            {/* Confirmed round */}

            <div>

              <p className="text-xs text-[var(--color-text-faint)] mb-1">
                Confirmed round
              </p>

              <p className="text-sm text-white font-mono">
                {blockchainVerification?.confirmed_round ?? '-'}
              </p>

            </div>

          </div>

        </div>

      </div>

    </div>

  )
}