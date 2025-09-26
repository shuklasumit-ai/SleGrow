// Helper function to clean HTML and extract readable text preview
export function getCleanPreview(body?: string): string {
  if (!body) return '';
  
  // Remove HTML tags and MIME boundaries
  let clean = body.replace(/<[^>]*>/g, ' ');
  clean = clean.replace(/------=_Part_\d+_\d+\.\d+/g, '');
  clean = clean.replace(/Content-Type:.*?\r?\n/gi, '');
  clean = clean.replace(/Content-Transfer-Encoding:.*?\r?\n/gi, '');
  clean = clean.replace(/boundary=".*?"/gi, '');
  
  // Decode HTML entities
  clean = clean.replace(/&nbsp;/g, ' ');
  clean = clean.replace(/&amp;/g, '&');
  clean = clean.replace(/&lt;/g, '<');
  clean = clean.replace(/&gt;/g, '>');
  clean = clean.replace(/&quot;/g, '"');
  
  // Clean whitespace
  clean = clean.replace(/\s+/g, ' ').trim();
  
  return clean.substring(0, 100);
}

// Helper function to clean email body for detailed view
export function getCleanEmailBody(body?: string): string {
  if (!body) return '';
  
  // The email body should already be cleaned by the server-side MIME processor
  // This is just for any additional frontend cleanup
  let clean = body;
  
  // Remove any remaining HTML tags
  if (clean.includes('<')) {
    clean = clean.replace(/<script[^>]*>.*?<\/script>/gi, '');
    clean = clean.replace(/<style[^>]*>.*?<\/style>/gi, '');
    clean = clean.replace(/<[^>]*>/g, ' ');
    
    // Decode HTML entities
    clean = clean.replace(/&nbsp;/g, ' ');
    clean = clean.replace(/&amp;/g, '&');
    clean = clean.replace(/&lt;/g, '<');
    clean = clean.replace(/&gt;/g, '>');
    clean = clean.replace(/&quot;/g, '"');
  }
  
  // Clean up any remaining whitespace
  clean = clean.replace(/\s+/g, ' ').trim();
  
  return clean;
}