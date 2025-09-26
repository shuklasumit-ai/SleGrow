import { db } from './db.js';
import { activityTemplates } from '../shared/schema.js';

// Sample template data with proper section structure
const sampleTemplates = [
  {
    name: "Sales Call Template",
    description: "Comprehensive template for logging sales calls with prospects and customers",
    activityTypeId: 1, // Phone Call
    isDefault: true,
    isActive: true,
    templateData: {
      sections: [
        {
          id: "call-details",
          name: "Call Details",
          description: "Basic information about the call",
          hasTopSeparator: false,
          hasBottomSeparator: true,
          rows: [
            {
              id: "row-1",
              columnLayout: 2,
              fields: [
                {
                  id: "contact-person",
                  type: "text",
                  label: "Contact Person",
                  placeholder: "Name of person contacted",
                  required: true,
                  disabled: false,
                  defaultValue: "",
                  validation: {}
                },
                {
                  id: "call-duration",
                  type: "number",
                  label: "Call Duration (minutes)",
                  placeholder: "30",
                  required: true,
                  disabled: false,
                  defaultValue: "",
                  validation: { min: 1, max: 480 }
                }
              ]
            },
            {
              id: "row-2",
              columnLayout: 1,
              fields: [
                {
                  id: "call-purpose",
                  type: "select",
                  label: "Call Purpose",
                  placeholder: "Select purpose",
                  required: true,
                  disabled: false,
                  options: ["Discovery", "Demo", "Follow-up", "Closing", "Support"],
                  defaultValue: "",
                  validation: {}
                }
              ]
            }
          ]
        },
        {
          id: "call-summary",
          name: "Call Summary",
          description: "Detailed summary and outcomes",
          hasTopSeparator: true,
          hasBottomSeparator: false,
          rows: [
            {
              id: "row-3",
              columnLayout: 1,
              fields: [
                {
                  id: "discussion-points",
                  type: "textarea",
                  label: "Key Discussion Points",
                  placeholder: "What was discussed during the call...",
                  required: true,
                  disabled: false,
                  defaultValue: "",
                  validation: { minLength: 10 }
                }
              ]
            },
            {
              id: "row-4",
              columnLayout: 2,
              fields: [
                {
                  id: "next-steps",
                  type: "textarea",
                  label: "Next Steps",
                  placeholder: "What actions need to be taken...",
                  required: true,
                  disabled: false,
                  defaultValue: "",
                  validation: {}
                },
                {
                  id: "follow-up-date",
                  type: "date",
                  label: "Follow-up Date",
                  placeholder: "",
                  required: false,
                  disabled: false,
                  defaultValue: "",
                  validation: {}
                }
              ]
            }
          ]
        }
      ]
    },
    createdBy: 1
  },
  {
    name: "Meeting Template",
    description: "Template for logging internal and external meetings",
    activityTypeId: 3, // Meeting
    isDefault: true,
    isActive: true,
    templateData: {
      sections: [
        {
          id: "meeting-info",
          name: "Meeting Information",
          description: "Basic meeting details",
          hasTopSeparator: false,
          hasBottomSeparator: true,
          rows: [
            {
              id: "row-1",
              columnLayout: 2,
              fields: [
                {
                  id: "meeting-type",
                  type: "select",
                  label: "Meeting Type",
                  placeholder: "Select type",
                  required: true,
                  disabled: false,
                  options: ["Internal", "Client Meeting", "Vendor Meeting", "Demo", "Training"],
                  defaultValue: "",
                  validation: {}
                },
                {
                  id: "attendees-count",
                  type: "number",
                  label: "Number of Attendees",
                  placeholder: "5",
                  required: true,
                  disabled: false,
                  defaultValue: "",
                  validation: { min: 1, max: 50 }
                }
              ]
            },
            {
              id: "row-2",
              columnLayout: 1,
              fields: [
                {
                  id: "meeting-agenda",
                  type: "textarea",
                  label: "Meeting Agenda",
                  placeholder: "Main topics to be discussed...",
                  required: true,
                  disabled: false,
                  defaultValue: "",
                  validation: { minLength: 10 }
                }
              ]
            }
          ]
        },
        {
          id: "outcomes",
          name: "Meeting Outcomes",
          description: "Results and action items",
          hasTopSeparator: true,
          hasBottomSeparator: false,
          rows: [
            {
              id: "row-3",
              columnLayout: 1,
              fields: [
                {
                  id: "key-decisions",
                  type: "textarea",
                  label: "Key Decisions Made",
                  placeholder: "Important decisions reached during the meeting...",
                  required: true,
                  disabled: false,
                  defaultValue: "",
                  validation: {}
                }
              ]
            },
            {
              id: "row-4",
              columnLayout: 2,
              fields: [
                {
                  id: "action-items",
                  type: "textarea",
                  label: "Action Items",
                  placeholder: "Tasks and responsibilities assigned...",
                  required: true,
                  disabled: false,
                  defaultValue: "",
                  validation: {}
                },
                {
                  id: "meeting-rating",
                  type: "select",
                  label: "Meeting Effectiveness",
                  placeholder: "Rate the meeting",
                  required: false,
                  disabled: false,
                  options: ["Excellent", "Good", "Average", "Poor"],
                  defaultValue: "",
                  validation: {}
                }
              ]
            }
          ]
        }
      ]
    },
    createdBy: 1
  }
];

export async function seedActivityTemplates() {
  try {
    console.log('Seeding activity templates...');
    
    for (const template of sampleTemplates) {
      await db.insert(activityTemplates).values(template as any).onConflictDoNothing();
    }
    
    console.log('Activity templates seeded successfully');
  } catch (error) {
    console.error('Error seeding activity templates:', error);
    throw error;
  }
}

// Run if called directly
if (import.meta.url === `file://${process.argv[1]}`) {
  seedActivityTemplates()
    .then(() => {
      console.log('Seeding completed');
      process.exit(0);
    })
    .catch((error) => {
      console.error('Seeding failed:', error);
      process.exit(1);
    });
}