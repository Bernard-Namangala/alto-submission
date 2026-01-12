import { SiweMessage } from 'siwe';
import jwt from 'jsonwebtoken';
import { prisma } from '../config/database';

export async function generateNonce(): Promise<string> {
    return Math.random().toString(36).substring(2) + Date.now().toString(36);
}

export async function verifySignature(
    message: string,
    signature: string
): Promise<{ address: string; valid: boolean }> {
    try {
        const siweMessage = new SiweMessage(message);
        const fields = await siweMessage.verify({ signature });

        return {
            address: fields.data.address,
            valid: true
        };
    } catch (error) {
        console.error('Signature verification failed:', error);
        return { address: '', valid: false };
    }
}

export async function createOrUpdateUser(walletAddress: string) {
    return prisma.user.upsert({
        where: { walletAddress },
        update: {},
        create: {
            walletAddress
        }
    });
}

export function generateToken(userId: string, walletAddress: string): string {
    return jwt.sign(
        { userId, walletAddress },
        process.env.JWT_SECRET!,
        { expiresIn: '7d' }
    );
}

export function verifyToken(token: string): { userId: string; walletAddress: string } | null {
    try {
        return jwt.verify(token, process.env.JWT_SECRET!) as { userId: string; walletAddress: string };
    } catch (error) {
        return null;
    }
}
