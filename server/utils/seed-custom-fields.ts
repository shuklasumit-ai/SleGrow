import { CustomFieldStorage } from "../storage/storage-custom-fields";

const customFieldStorage = new CustomFieldStorage();

export async function seedDefaultCustomFields() {
  try {
    // Check if we already have field groups
    const existingGroups = await customFieldStorage.getFieldGroups();
    if (existingGroups.length > 0) {
      console.log('Custom fields already seeded');
      return;
    }

    // Create default field groups
    const businessGroup = await customFieldStorage.createFieldGroup({
      name: "Business Information",
      description: "Fields related to company size, industry, and business details",
      sortOrder: 0,
    });

    const contactGroup = await customFieldStorage.createFieldGroup({
      name: "Contact Preferences",
      description: "Communication preferences and contact-specific information",
      sortOrder: 10,
    });

    const salesGroup = await customFieldStorage.createFieldGroup({
      name: "Sales Information",
      description: "Sales-specific fields for lead qualification and tracking",
      sortOrder: 20,
    });

    // Create default custom fields
    const defaultFields = [
      // Business Information Fields
      {
        name: "companySize",
        label: "Company Size",
        description: "Number of employees in the company",
        fieldType: "dropdown" as const,
        validationRules: {
          options: ["1-10", "11-50", "51-200", "201-1000", "1000+"]
        },
        isRequired: false,
        isSearchable: true,
        isFilterable: true,
        fieldGroupId: businessGroup.id,
        sortOrder: 0,
      },
      {
        name: "annualRevenue",
        label: "Annual Revenue",
        description: "Company's annual revenue range",
        fieldType: "dropdown" as const,
        validationRules: {
          options: ["< $1M", "$1M - $10M", "$10M - $50M", "$50M - $100M", "> $100M"]
        },
        isRequired: false,
        isSearchable: true,
        isFilterable: true,
        fieldGroupId: businessGroup.id,
        sortOrder: 10,
      },
      {
        name: "decisionTimeframe",
        label: "Decision Timeframe",
        description: "When are they looking to make a decision?",
        fieldType: "dropdown" as const,
        validationRules: {
          options: ["Immediate", "Within 1 month", "1-3 months", "3-6 months", "6+ months"]
        },
        isRequired: false,
        isSearchable: true,
        isFilterable: true,
        fieldGroupId: businessGroup.id,
        sortOrder: 20,
      },

      // Contact Preferences Fields
      {
        name: "preferredContactMethod",
        label: "Preferred Contact Method",
        description: "How does the lead prefer to be contacted?",
        fieldType: "multiselect" as const,
        validationRules: {
          options: ["Email", "Phone", "SMS", "LinkedIn", "Video Call"]
        },
        isRequired: false,
        isSearchable: true,
        isFilterable: true,
        fieldGroupId: contactGroup.id,
        sortOrder: 0,
      },
      {
        name: "bestTimeToCall",
        label: "Best Time to Call",
        description: "Preferred time of day for phone contact",
        fieldType: "dropdown" as const,
        validationRules: {
          options: ["Morning (9-12 PM)", "Afternoon (12-5 PM)", "Evening (5-8 PM)", "Weekends Only"]
        },
        isRequired: false,
        isSearchable: true,
        isFilterable: true,
        fieldGroupId: contactGroup.id,
        sortOrder: 10,
      },
      {
        name: "timezone",
        label: "Timezone",
        description: "Lead's timezone for scheduling purposes",
        fieldType: "dropdown" as const,
        validationRules: {
          options: ["EST", "CST", "MST", "PST", "GMT", "CET", "IST", "JST", "AEST"]
        },
        isRequired: false,
        isSearchable: false,
        isFilterable: true,
        fieldGroupId: contactGroup.id,
        sortOrder: 20,
      },

      // Sales Information Fields
      {
        name: "leadScore",
        label: "Lead Score",
        description: "Numeric score representing lead quality (0-100)",
        fieldType: "number" as const,
        defaultValue: "0",
        isRequired: false,
        isSearchable: true,
        isFilterable: true,
        fieldGroupId: salesGroup.id,
        sortOrder: 0,
      },
      {
        name: "budget",
        label: "Budget Range",
        description: "Lead's budget for the solution",
        fieldType: "dropdown" as const,
        validationRules: {
          options: ["< $10K", "$10K - $50K", "$50K - $100K", "$100K - $500K", "> $500K"]
        },
        isRequired: false,
        isSearchable: true,
        isFilterable: true,
        fieldGroupId: salesGroup.id,
        sortOrder: 10,
      },
      {
        name: "painPoints",
        label: "Primary Pain Points",
        description: "Key challenges the lead is facing",
        fieldType: "multiselect" as const,
        validationRules: {
          options: [
            "Cost Reduction", 
            "Efficiency Improvement", 
            "Scalability Issues", 
            "Compliance Requirements",
            "Integration Challenges",
            "Security Concerns",
            "User Experience",
            "Reporting & Analytics"
          ]
        },
        isRequired: false,
        isSearchable: true,
        isFilterable: true,
        fieldGroupId: salesGroup.id,
        sortOrder: 20,
      },
      {
        name: "competitorEvaluation",
        label: "Competitors Being Evaluated",
        description: "Other solutions the lead is considering",
        fieldType: "textarea" as const,
        isRequired: false,
        isSearchable: true,
        isFilterable: false,
        fieldGroupId: salesGroup.id,
        sortOrder: 30,
      },
    ];

    // Insert default fields
    for (const fieldData of defaultFields) {
      await customFieldStorage.createCustomFieldDefinition(fieldData);
    }

    console.log('Default custom fields seeded successfully');
    return true;
  } catch (error) {
    console.error('Error seeding default custom fields:', error);
    return false;
  }
}