/**
 * Encryption utilities using native WebCrypto API (AES-256-GCM)
 */

export interface EncryptedExport {
	encrypted: true;
	algorithm: 'AES-GCM-256';
	iv: string;    // Base64 encoded IV
	salt: string;  // Base64 encoded salt for PBKDF2
	data: string;  // Base64 encoded encrypted JSON
}

function arrayBufferToBase64(buffer: ArrayBuffer): string {
	const bytes = new Uint8Array(buffer);
	let binary = '';
	for (let i = 0; i < bytes.byteLength; i++) {
		binary += String.fromCharCode(bytes[i]);
	}
	return btoa(binary);
}

function base64ToArrayBuffer(base64: string): ArrayBuffer {
	const binary = atob(base64);
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) {
		bytes[i] = binary.charCodeAt(i);
	}
	return bytes.buffer;
}

async function deriveKey(password: string, salt: Uint8Array): Promise<CryptoKey> {
	const encoder = new TextEncoder();
	const keyMaterial = await crypto.subtle.importKey(
		'raw',
		encoder.encode(password),
		'PBKDF2',
		false,
		['deriveBits', 'deriveKey']
	);

	return crypto.subtle.deriveKey(
		{
			name: 'PBKDF2',
			salt: salt.buffer as ArrayBuffer,
			iterations: 100000,
			hash: 'SHA-256'
		},
		keyMaterial,
		{ name: 'AES-GCM', length: 256 },
		false,
		['encrypt', 'decrypt']
	);
}

export async function encryptData(data: string, password: string): Promise<EncryptedExport> {
	const salt = crypto.getRandomValues(new Uint8Array(16));
	const iv = crypto.getRandomValues(new Uint8Array(12));
	const key = await deriveKey(password, salt);

	const encoder = new TextEncoder();
	const encrypted = await crypto.subtle.encrypt(
		{ name: 'AES-GCM', iv },
		key,
		encoder.encode(data)
	);

	return {
		encrypted: true,
		algorithm: 'AES-GCM-256',
		iv: arrayBufferToBase64(iv.buffer as ArrayBuffer),
		salt: arrayBufferToBase64(salt.buffer as ArrayBuffer),
		data: arrayBufferToBase64(encrypted)
	};
}

export async function decryptData(encrypted: EncryptedExport, password: string): Promise<string> {
	const salt = new Uint8Array(base64ToArrayBuffer(encrypted.salt));
	const iv = new Uint8Array(base64ToArrayBuffer(encrypted.iv));
	const data = base64ToArrayBuffer(encrypted.data);

	const key = await deriveKey(password, salt);

	const decrypted = await crypto.subtle.decrypt(
		{ name: 'AES-GCM', iv },
		key,
		data
	);

	const decoder = new TextDecoder();
	return decoder.decode(decrypted);
}
