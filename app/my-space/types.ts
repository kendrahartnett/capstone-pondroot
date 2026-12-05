export type SavedResume={id:string;title:string;draft:string;revision:number;updated_at:string};
export type SavedSkill={id:string;name:string;category:'power'|'work';explanation:string};
export type Progress={document_status:'not_started'|'gathering'|'ready';ats_complete:boolean;application_complete:boolean;interview_complete:boolean;resources_explored:boolean};
export type Work={resumes:SavedResume[];skills:SavedSkill[];progress:Progress};
export const emptyProgress:Progress={document_status:'not_started',ats_complete:false,application_complete:false,interview_complete:false,resources_explored:false};
export const applicationStatuses=['interested','applied','interview','follow_up','offer','closed'] as const;
export type ApplicationStatus=typeof applicationStatuses[number];
export type Application={id:string;title:string;company:string;url:string;applied_on:string|null;status:ApplicationStatus;notes:string;follow_up_on:string|null;resume_id:string|null;opportunity_id:string|null;revision:number;updated_at:string};
