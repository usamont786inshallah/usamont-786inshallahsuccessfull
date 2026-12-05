const PUBLIC_WEB3FORMS_ACCESS_KEY =
  import.meta.env.PUBLIC_WEB3FORMS_ACCESS_KEY || 'e61be9ac-6fbf-4a9b-b370-4ebc116eb7fb';

export interface Web3FormsClientResult {
  success: boolean;
  message?: string;
}

/**
 * Dispatches form payload directly from the user's browser to Web3Forms.
 * Web3Forms blocks server-side API calls on free plans (Cloudflare / 403),
 * so client-side browser dispatch ensures reliable delivery to info@usamont.com.
 */
export async function submitWeb3FormsClient(
  payload: Record<string, any>
): Promise<Web3FormsClientResult> {
  try {
    const res = await fetch('https://api.web3forms.com/submit', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json'
      },
      body: JSON.stringify({
        access_key: PUBLIC_WEB3FORMS_ACCESS_KEY,
        from_name: 'USAMont Website',
        ...payload
      })
    });

    const data = await res.json().catch(() => null);
    const success = Boolean(res.ok && data?.success);

    if (!success) {
      console.warn('[Web3Forms Client Dispatch Warning]', data || res.status);
    }

    return {
      success,
      message: data?.message || (success ? 'Delivered to info@usamont.com' : `HTTP ${res.status}`)
    };
  } catch (err: any) {
    console.warn('[Web3Forms Client Dispatch Error]', err);
    return {
      success: false,
      message: err?.message || 'Network error dispatching email notification'
    };
  }
}
