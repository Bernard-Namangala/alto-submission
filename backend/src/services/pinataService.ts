/**
 * Pinata IPFS Service
 * Uploads invoice metadata to IPFS via Pinata
 */

const PINATA_API_URL = 'https://api.pinata.cloud';

interface InvoiceMetadata {
    invoiceId: number;
    amount: string;
    token: string;
    payee: string;
    payer: string;
    dueDate: string;
    status: string;
    paymentMode: string;
    description?: string;
    items?: Array<{
        description: string;
        quantity: number;
        rate: string;
        amount: string;
    }>;
    createdAt: string;
}

/**
 * Upload invoice metadata to IPFS via Pinata
 * Returns the IPFS CID (Content Identifier)
 */
export async function uploadInvoiceMetadata(metadata: InvoiceMetadata): Promise<string> {
    const pinataJwt = process.env.PINATA_JWT;

    if (!pinataJwt) {
        throw new Error('PINATA_JWT not configured');
    }

    try {
        // Format as ERC-721 metadata standard
        const nftMetadata = {
            name: `Alto Invoice #${metadata.invoiceId}`,
            description: metadata.description || `Payment invoice from ${metadata.payee} to ${metadata.payer}`,
            external_url: `https://alto.finance/invoice/${metadata.invoiceId}`,

            // These are the attributes that will show in OpenSea, etc.
            attributes: [
                {
                    trait_type: "Invoice ID",
                    value: metadata.invoiceId
                },
                {
                    trait_type: "Amount",
                    value: metadata.amount,
                    display_type: "number"
                },
                {
                    trait_type: "Token",
                    value: metadata.token
                },
                {
                    trait_type: "Payee",
                    value: metadata.payee
                },
                {
                    trait_type: "Payer",
                    value: metadata.payer
                },
                {
                    trait_type: "Due Date",
                    value: metadata.dueDate.split('T')[0]
                },
                {
                    trait_type: "Status",
                    value: metadata.status
                },
                {
                    trait_type: "Payment Mode",
                    value: metadata.paymentMode
                }
            ],

            // Line items if present
            properties: {
                items: metadata.items || [],
                amount_wei: metadata.amount,
                invoice_id: metadata.invoiceId
            }
        };

        console.log(`📤 Uploading invoice #${metadata.invoiceId} metadata to IPFS...`);

        // Upload to Pinata using REST API
        const response = await fetch(`${PINATA_API_URL}/pinning/pinJSONToIPFS`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${pinataJwt}`
            },
            body: JSON.stringify({
                pinataContent: nftMetadata,
                pinataMetadata: {
                    name: `alto-invoice-${metadata.invoiceId}`
                }
            })
        });

        if (!response.ok) {
            const errorText = await response.text();
            throw new Error(`Pinata API error: ${response.status} - ${errorText}`);
        }

        const result = await response.json() as { IpfsHash: string };

        console.log(`✅ Invoice #${metadata.invoiceId} metadata uploaded to IPFS: ${result.IpfsHash}`);

        return result.IpfsHash;

    } catch (error: any) {
        console.error('❌ IPFS upload failed:', error.message);
        throw error;
    }
}

/**
 * Get the full IPFS URL for a CID
 */
export function getIpfsUrl(cid: string): string {
    const gateway = process.env.PINATA_GATEWAY || 'gateway.pinata.cloud';
    return `https://${gateway}/ipfs/${cid}`;
}

/**
 * Unpin old metadata (optional - for cleanup)
 */
export async function unpinMetadata(cid: string): Promise<void> {
    const pinataJwt = process.env.PINATA_JWT;

    if (!pinataJwt) {
        console.warn('PINATA_JWT not configured, cannot unpin');
        return;
    }

    try {
        const response = await fetch(`${PINATA_API_URL}/pinning/unpin/${cid}`, {
            method: 'DELETE',
            headers: {
                'Authorization': `Bearer ${pinataJwt}`
            }
        });

        if (response.ok) {
            console.log(`🗑️ Unpinned IPFS hash: ${cid}`);
        }
    } catch (error: any) {
        console.warn(`Failed to unpin ${cid}:`, error.message);
    }
}
