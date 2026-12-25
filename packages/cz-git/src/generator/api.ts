import url from 'node:url'
import process from 'node:process'
import { style } from '@cz-git/inquirer'
import HttpsProxyAgent from 'https-proxy-agent'
import { isNodeVersionInRange, log, transformSubjectCase } from '../shared'
import type { CommitizenGitOptions } from '../shared'
import {
    EmptyAICompletionError,
    bodyToNodeReadable,
    ensureVisibleSubjects,
    readChatCompletionStreamToSubjects,
} from '../shared/utils/stream'

/** Enough headroom for reasoning + short subject (legacy default was 200). */
const AI_MAX_COMPLETION_TOKENS = 4096

/** Streaming first byte and full generation can exceed the old 10s window. */
const AI_FETCH_TIMEOUT_MS = 60 * 1000

export async function fetchOpenAIMessage(options: CommitizenGitOptions, prompt: string) {
    if (!options.openAIToken) {
        log('err', `Not Found OpenAI API Key, Please use setup command ${style.cyan('`npx -y czg --api-key="sk-XXXX"`')}`)
        throw new Error('See guide page: https://cz-git.qbb.sh/recipes/openai#setup-openai-token')
    }

    const aiContext = useModelStrategy(options, prompt)

    const httpProxy = options.apiProxy || process.env.https_proxy || process.env.all_proxy || process.env.ALL_PROXY || process.env.http_proxy
    let agent: any
    if (httpProxy) {
        // eslint-disable-next-line node/no-deprecated-api
        const proxyUrl = url?.parse(httpProxy) || new url.URL(httpProxy)
        // @ts-expect-error
        agent = new HttpsProxyAgent(proxyUrl)
        agent.path = agent?.pathname
    }

    try {
        const { default: fetch } = await import('node-fetch-cjs')
        const response = await fetch(aiContext.url, {
            agent,
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${options.openAIToken}`,
            },
            method: 'POST',
            body: JSON.stringify(aiContext.payload),
            signal: isNodeVersionInRange(18) ? AbortSignal?.timeout(AI_FETCH_TIMEOUT_MS) : undefined,
        })

        if (
            !response.status
            || response.status < 200
            || response.status > 299
        ) {
            const errorJson: any = await response.json()
            throw new APIError(errorJson?.error?.message, response.status)
        }

        const choiceCount = options.aiNumber || 1
        const readable = bodyToNodeReadable(response.body)
        const rawSubjects = await readChatCompletionStreamToSubjects(readable, choiceCount)
        // Re-check after normalize/trim so blank-after-parse never reaches confirm.
        return ensureVisibleSubjects(rawSubjects.map(s => parseAISubject(options, s)))
    }
    catch (err: any) {
        if (err instanceof EmptyAICompletionError) {
            log('err', err.message)
            throw err
        }

        let errorMsg = 'Fetch OpenAI API message failure.'
        if (err instanceof APIError) {
            errorMsg += ` The response HTTP Code: ${err.code}`
            if (err.code === 500)
                errorMsg += '; Check the API status: https://status.openai.com'
        }

        if (err.type === 'request-timeout')
            errorMsg += `. ${style.bold(style.underline('Request Timeout'))} \n${style.yellow('[tip]>>>: If your country is unable to request the OpenAI API.\nCLI support for using http proxy like \`http_proxy\`, \`all_proxy\`.\nOr setup proxy e.g')} ${style.cyan('\`npx czg --api-proxy="http://127.0.0.1:1080"\`')}`

        if (!isNodeVersionInRange(16, 5))
            errorMsg = 'Node.js version >= v16.5.0 is required'

        log('err', errorMsg)
        throw new Error(err.message)
    }
}

// https://platform.openai.com/docs/api-reference/chat/create
export function useModelStrategy(options: CommitizenGitOptions, prompt: string) {
    const payload: Record<string, unknown> = {
        model: options.aiModel,
        messages: [{ role: 'user', content: prompt }],
        stream: true,
        top_p: 1,
        temperature: 0.7,
        max_tokens: AI_MAX_COMPLETION_TOKENS,
        n: options.aiNumber || 1,
    }

    // `null` deletes instead of overriding: some models reject a field at any
    // value, e.g. `max_tokens` on models that require `max_completion_tokens`.
    for (const [key, value] of Object.entries(options.apiExtraBody ?? {})) {
        if (value === null)
            delete payload[key]
        else
            payload[key] = value
    }

    return {
        payload,
        // Accept endpoints saved with a trailing slash (e.g. `http://localhost:11434/v1/`);
        // a doubled slash (`/v1//chat/completions`) is a 404 on many servers.
        url: `${options.apiEndpoint?.replace(/\/+$/, '')}/chat/completions`,
    }
}

function parseAISubject(options: CommitizenGitOptions, subject?: string) {
    if (!subject)
        return ''
    return transformSubjectCase(
        options,
        subject
            .trim()
            .replace(/(\r\n|\n|\r)/g, '')
            .replace(/[.。]$/, '')
            .replace(/^"|"$/g, ''),
    )
}

class APIError extends Error {
    public code: number

    constructor(message: string, code: number) {
        super(message)
        this.name = 'APIError'
        this.code = code
    }
}
