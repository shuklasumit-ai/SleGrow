import { Router } from "express";
import { z } from "zod";
import { storage } from "../storage/index";
import {
  insertQuoteSchema,
  updateQuoteSchema,
  insertQuoteLineItemSchema,
  updateQuoteLineItemSchema,
  insertQuoteDiscountSchema,
  insertQuoteTaxSchema,
  insertQuoteFeeSchema,
  insertQuoteActivityLogSchema,
  type InsertQuote,
  type UpdateQuote,
  type InsertQuoteLineItem,
  type UpdateQuoteLineItem,
  type InsertQuoteDiscount,
  type InsertQuoteTax,
  type InsertQuoteFee,
  type InsertQuoteActivityLog
} from "../../shared/schema";

const router = Router();

// =================================
// QUOTE MANAGEMENT ROUTES
// =================================

// GET /api/quotes - Get all quotes
router.get("/quotes", async (req, res) => {
  try {
    const quotes = await storage.getQuotes();
    res.json(quotes);
  } catch (error) {
    console.error("Error fetching quotes:", error);
    res.status(500).json({ message: "Failed to fetch quotes" });
  }
});

// GET /api/quotes/:id - Get quote by ID
router.get("/quotes/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const quote = await storage.getQuote(id);
    if (!quote) {
      return res.status(404).json({ message: "Quote not found" });
    }

    res.json(quote);
  } catch (error) {
    console.error("Error fetching quote:", error);
    res.status(500).json({ message: "Failed to fetch quote" });
  }
});

// GET /api/quotes/:id/complete - Get complete quote with all related data
router.get("/quotes/:id/complete", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const [quote, lineItems, discounts, taxes, fees, activityLog] = await Promise.all([
      storage.getQuote(id),
      storage.getQuoteLineItems(id),
      storage.getQuoteDiscounts(id),
      storage.getQuoteTaxes(id),
      storage.getQuoteFees(id),
      storage.getQuoteActivityLog(id)
    ]);

    if (!quote) {
      return res.status(404).json({ message: "Quote not found" });
    }

    res.json({
      ...quote,
      lineItems,
      discounts,
      taxes,
      fees,
      activityLog
    });
  } catch (error) {
    console.error("Error fetching complete quote:", error);
    res.status(500).json({ message: "Failed to fetch complete quote" });
  }
});

// GET /api/leads/:leadId/quotes - Get quotes for a specific lead
router.get("/leads/:leadId/quotes", async (req, res) => {
  try {
    const leadId = parseInt(req.params.leadId);
    if (isNaN(leadId)) {
      return res.status(400).json({ message: "Invalid lead ID" });
    }

    const quotes = await storage.getQuotesByLead(leadId);
    res.json(quotes);
  } catch (error) {
    console.error("Error fetching quotes for lead:", error);
    res.status(500).json({ message: "Failed to fetch quotes for lead" });
  }
});

// POST /api/quotes - Create new quote
router.post("/quotes", async (req, res) => {
  try {
    const { lineItems, taxes, fees, totals, ...quoteData } = req.body;
    
    const validation = insertQuoteSchema.safeParse(quoteData);
    if (!validation.success) {
      return res.status(400).json({ 
        message: "Invalid quote data", 
        errors: validation.error.errors 
      });
    }

    // Create quote with comprehensive data
    const quote = await storage.createQuoteWithComponents(validation.data, {
      lineItems: lineItems || [],
      taxes: taxes || [],
      fees: fees || [],
      totals: totals || {}
    });
    
    res.status(201).json(quote);
  } catch (error) {
    console.error("Error creating quote:", error);
    res.status(500).json({ message: "Failed to create quote" });
  }
});

// PUT /api/quotes/:id - Update quote
router.put("/quotes/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const validation = updateQuoteSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        message: "Invalid quote data", 
        errors: validation.error.errors 
      });
    }

    const quote = await storage.updateQuote(id, validation.data);
    res.json(quote);
  } catch (error) {
    console.error("Error updating quote:", error);
    res.status(500).json({ message: "Failed to update quote" });
  }
});

// DELETE /api/quotes/:id - Delete quote
router.delete("/quotes/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const success = await storage.deleteQuote(id);
    if (!success) {
      return res.status(404).json({ message: "Quote not found" });
    }

    res.json({ message: "Quote deleted successfully" });
  } catch (error) {
    console.error("Error deleting quote:", error);
    res.status(500).json({ message: "Failed to delete quote" });
  }
});

// POST /api/quotes/:id/duplicate - Duplicate quote
router.post("/quotes/:id/duplicate", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { createdBy } = req.body;
    
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }
    
    if (!createdBy) {
      return res.status(400).json({ message: "createdBy is required" });
    }

    const duplicatedQuote = await storage.duplicateQuote(id, createdBy);
    res.status(201).json(duplicatedQuote);
  } catch (error) {
    console.error("Error duplicating quote:", error);
    res.status(500).json({ message: "Failed to duplicate quote" });
  }
});

// =================================
// QUOTE LINE ITEMS ROUTES
// =================================

// GET /api/quotes/:quoteId/line-items - Get quote line items
router.get("/quotes/:quoteId/line-items", async (req, res) => {
  try {
    const quoteId = parseInt(req.params.quoteId);
    if (isNaN(quoteId)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const lineItems = await storage.getQuoteLineItems(quoteId);
    res.json(lineItems);
  } catch (error) {
    console.error("Error fetching quote line items:", error);
    res.status(500).json({ message: "Failed to fetch quote line items" });
  }
});

// POST /api/quotes/:quoteId/line-items - Add line item to quote
router.post("/quotes/:quoteId/line-items", async (req, res) => {
  try {
    const quoteId = parseInt(req.params.quoteId);
    if (isNaN(quoteId)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const validation = insertQuoteLineItemSchema.safeParse({
      ...req.body,
      quoteId
    });
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: "Invalid line item data", 
        errors: validation.error.errors 
      });
    }

    const lineItem = await storage.addQuoteLineItem(validation.data);
    res.status(201).json(lineItem);
  } catch (error) {
    console.error("Error adding quote line item:", error);
    res.status(500).json({ message: "Failed to add quote line item" });
  }
});

// PUT /api/quote-line-items/:id - Update line item
router.put("/quote-line-items/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid line item ID" });
    }

    const validation = updateQuoteLineItemSchema.safeParse(req.body);
    if (!validation.success) {
      return res.status(400).json({ 
        message: "Invalid line item data", 
        errors: validation.error.errors 
      });
    }

    const lineItem = await storage.updateQuoteLineItem(id, validation.data);
    res.json(lineItem);
  } catch (error) {
    console.error("Error updating quote line item:", error);
    res.status(500).json({ message: "Failed to update quote line item" });
  }
});

// DELETE /api/quote-line-items/:id - Delete line item
router.delete("/quote-line-items/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid line item ID" });
    }

    const success = await storage.deleteQuoteLineItem(id);
    if (!success) {
      return res.status(404).json({ message: "Line item not found" });
    }

    res.json({ message: "Line item deleted successfully" });
  } catch (error) {
    console.error("Error deleting quote line item:", error);
    res.status(500).json({ message: "Failed to delete quote line item" });
  }
});

// =================================
// QUOTE DISCOUNTS ROUTES
// =================================

// GET /api/quotes/:quoteId/discounts - Get quote discounts
router.get("/quotes/:quoteId/discounts", async (req, res) => {
  try {
    const quoteId = parseInt(req.params.quoteId);
    if (isNaN(quoteId)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const discounts = await storage.getQuoteDiscounts(quoteId);
    res.json(discounts);
  } catch (error) {
    console.error("Error fetching quote discounts:", error);
    res.status(500).json({ message: "Failed to fetch quote discounts" });
  }
});

// POST /api/quotes/:quoteId/discounts - Add discount to quote
router.post("/quotes/:quoteId/discounts", async (req, res) => {
  try {
    const quoteId = parseInt(req.params.quoteId);
    if (isNaN(quoteId)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const validation = insertQuoteDiscountSchema.safeParse({
      ...req.body,
      quoteId
    });
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: "Invalid discount data", 
        errors: validation.error.errors 
      });
    }

    const discount = await storage.addQuoteDiscount(validation.data);
    res.status(201).json(discount);
  } catch (error) {
    console.error("Error adding quote discount:", error);
    res.status(500).json({ message: "Failed to add quote discount" });
  }
});

// DELETE /api/quote-discounts/:id - Delete discount
router.delete("/quote-discounts/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid discount ID" });
    }

    const success = await storage.deleteQuoteDiscount(id);
    if (!success) {
      return res.status(404).json({ message: "Discount not found" });
    }

    res.json({ message: "Discount deleted successfully" });
  } catch (error) {
    console.error("Error deleting quote discount:", error);
    res.status(500).json({ message: "Failed to delete quote discount" });
  }
});

// =================================
// QUOTE TAXES ROUTES
// =================================

// GET /api/quotes/:quoteId/taxes - Get quote taxes
router.get("/quotes/:quoteId/taxes", async (req, res) => {
  try {
    const quoteId = parseInt(req.params.quoteId);
    if (isNaN(quoteId)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const taxes = await storage.getQuoteTaxes(quoteId);
    res.json(taxes);
  } catch (error) {
    console.error("Error fetching quote taxes:", error);
    res.status(500).json({ message: "Failed to fetch quote taxes" });
  }
});

// POST /api/quotes/:quoteId/taxes - Add tax to quote
router.post("/quotes/:quoteId/taxes", async (req, res) => {
  try {
    const quoteId = parseInt(req.params.quoteId);
    if (isNaN(quoteId)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const validation = insertQuoteTaxSchema.safeParse({
      ...req.body,
      quoteId
    });
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: "Invalid tax data", 
        errors: validation.error.errors 
      });
    }

    const tax = await storage.addQuoteTax(validation.data);
    res.status(201).json(tax);
  } catch (error) {
    console.error("Error adding quote tax:", error);
    res.status(500).json({ message: "Failed to add quote tax" });
  }
});

// DELETE /api/quote-taxes/:id - Delete tax
router.delete("/quote-taxes/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid tax ID" });
    }

    const success = await storage.deleteQuoteTax(id);
    if (!success) {
      return res.status(404).json({ message: "Tax not found" });
    }

    res.json({ message: "Tax deleted successfully" });
  } catch (error) {
    console.error("Error deleting quote tax:", error);
    res.status(500).json({ message: "Failed to delete quote tax" });
  }
});

// =================================
// QUOTE FEES ROUTES
// =================================

// GET /api/quotes/:quoteId/fees - Get quote fees
router.get("/quotes/:quoteId/fees", async (req, res) => {
  try {
    const quoteId = parseInt(req.params.quoteId);
    if (isNaN(quoteId)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const fees = await storage.getQuoteFees(quoteId);
    res.json(fees);
  } catch (error) {
    console.error("Error fetching quote fees:", error);
    res.status(500).json({ message: "Failed to fetch quote fees" });
  }
});

// POST /api/quotes/:quoteId/fees - Add fee to quote
router.post("/quotes/:quoteId/fees", async (req, res) => {
  try {
    const quoteId = parseInt(req.params.quoteId);
    if (isNaN(quoteId)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const validation = insertQuoteFeeSchema.safeParse({
      ...req.body,
      quoteId
    });
    
    if (!validation.success) {
      return res.status(400).json({ 
        message: "Invalid fee data", 
        errors: validation.error.errors 
      });
    }

    const fee = await storage.addQuoteFee(validation.data);
    res.status(201).json(fee);
  } catch (error) {
    console.error("Error adding quote fee:", error);
    res.status(500).json({ message: "Failed to add quote fee" });
  }
});

// DELETE /api/quote-fees/:id - Delete fee
router.delete("/quote-fees/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid fee ID" });
    }

    const success = await storage.deleteQuoteFee(id);
    if (!success) {
      return res.status(404).json({ message: "Fee not found" });
    }

    res.json({ message: "Fee deleted successfully" });
  } catch (error) {
    console.error("Error deleting quote fee:", error);
    res.status(500).json({ message: "Failed to delete quote fee" });
  }
});

// =================================
// QUOTE STATUS MANAGEMENT ROUTES
// =================================

// POST /api/quotes/:id/send - Send quote to customer
router.post("/quotes/:id/send", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { sentBy } = req.body;
    
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }
    
    if (!sentBy) {
      return res.status(400).json({ message: "sentBy is required" });
    }

    await storage.sendQuote(id, sentBy);
    res.json({ message: "Quote sent successfully" });
  } catch (error) {
    console.error("Error sending quote:", error);
    res.status(500).json({ message: "Failed to send quote" });
  }
});

// POST /api/quotes/:id/view - Mark quote as viewed (for customer tracking)
router.post("/quotes/:id/view", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { viewerEmail, viewerIP } = req.body;
    
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    await storage.markQuoteViewed(id, viewerEmail, viewerIP);
    res.json({ message: "Quote marked as viewed" });
  } catch (error) {
    console.error("Error marking quote as viewed:", error);
    res.status(500).json({ message: "Failed to mark quote as viewed" });
  }
});

// POST /api/quotes/:id/accept - Accept quote
router.post("/quotes/:id/accept", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { acceptedBy, customerEmail } = req.body;
    
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    await storage.acceptQuote(id, acceptedBy, customerEmail);
    res.json({ message: "Quote accepted successfully" });
  } catch (error) {
    console.error("Error accepting quote:", error);
    res.status(500).json({ message: "Failed to accept quote" });
  }
});

// POST /api/quotes/:id/reject - Reject quote
router.post("/quotes/:id/reject", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    const { rejectedBy, customerEmail, reason } = req.body;
    
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    await storage.rejectQuote(id, rejectedBy, customerEmail, reason);
    res.json({ message: "Quote rejected successfully" });
  } catch (error) {
    console.error("Error rejecting quote:", error);
    res.status(500).json({ message: "Failed to reject quote" });
  }
});

// =================================
// QUOTE CALCULATIONS AND UTILITIES
// =================================

// POST /api/quotes/:id/recalculate - Recalculate quote totals
router.post("/quotes/:id/recalculate", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    await storage.recalculateQuoteTotals(id);
    res.json({ message: "Quote totals recalculated successfully" });
  } catch (error) {
    console.error("Error recalculating quote totals:", error);
    res.status(500).json({ message: "Failed to recalculate quote totals" });
  }
});

// GET /api/quotes/:id/activity-log - Get quote activity log
router.get("/quotes/:id/activity-log", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid quote ID" });
    }

    const activityLog = await storage.getQuoteActivityLog(id);
    res.json(activityLog);
  } catch (error) {
    console.error("Error fetching quote activity log:", error);
    res.status(500).json({ message: "Failed to fetch quote activity log" });
  }
});

// GET /api/quotes/statistics - Get quote statistics
router.get("/quotes/statistics", async (req, res) => {
  try {
    const { leadId } = req.query;
    const leadIdNum = leadId ? parseInt(leadId as string) : undefined;
    
    const statistics = await storage.getQuoteStatistics(leadIdNum);
    res.json(statistics);
  } catch (error) {
    console.error("Error fetching quote statistics:", error);
    res.status(500).json({ message: "Failed to fetch quote statistics" });
  }
});

// =================================
// QUOTE TEMPLATES ROUTES
// =================================

// GET /api/quote-templates - Get all quote templates
router.get("/quote-templates", async (req, res) => {
  try {
    const templates = await storage.getQuoteTemplates();
    res.json(templates);
  } catch (error) {
    console.error("Error fetching quote templates:", error);
    res.status(500).json({ message: "Failed to fetch quote templates" });
  }
});

// GET /api/quote-templates/:id - Get quote template by ID
router.get("/quote-templates/:id", async (req, res) => {
  try {
    const id = parseInt(req.params.id);
    if (isNaN(id)) {
      return res.status(400).json({ message: "Invalid template ID" });
    }

    const template = await storage.getQuoteTemplate(id);
    if (!template) {
      return res.status(404).json({ message: "Quote template not found" });
    }

    res.json(template);
  } catch (error) {
    console.error("Error fetching quote template:", error);
    res.status(500).json({ message: "Failed to fetch quote template" });
  }
});

// =================================
// PRODUCT SEARCH FOR QUOTES
// =================================

// GET /api/quotes/products/search - Search products for quote line items
router.get("/quotes/products/search", async (req, res) => {
  try {
    const { q, currencyId } = req.query;
    const searchTerm = q as string;
    const currency = currencyId ? parseInt(currencyId as string) : 1; // Default to USD

    if (!searchTerm || searchTerm.length < 2) {
      return res.json([]);
    }

    // Get products with pricing for the specified currency
    const products = await storage.products.getProductsWithPricing(currency);
    
    // Filter by search term
    const filteredProducts = products.filter(product => 
      product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (product.description && product.description.toLowerCase().includes(searchTerm.toLowerCase()))
    );

    res.json(filteredProducts);
  } catch (error) {
    console.error("Error searching products for quotes:", error);
    res.status(500).json({ message: "Failed to search products" });
  }
});

export default router;