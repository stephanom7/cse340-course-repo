import db from './db.js';

const getAllProjects = async () => {
    const query = `
        SELECT p.project_id, p.organization_id, p.title, p.description, p.location, p.project_date, o.name AS organization_name
        FROM public.project p
        JOIN public.organization o ON p.organization_id = o.organization_id
        ORDER BY p.project_date ASC;
    `;
    const result = await db.query(query);
    return result.rows;
};

const getUpcomingProjects = async (number_of_projects = 5) => {
    const query = `
        SELECT p.project_id, p.organization_id, p.title, p.description, p.location, p.project_date, o.name AS organization_name
        FROM public.project p
        JOIN public.organization o ON p.organization_id = o.organization_id
        WHERE p.project_date >= CURRENT_DATE
        ORDER BY p.project_date ASC
        LIMIT $1;
    `;
    const result = await db.query(query, [number_of_projects]);
    return result.rows;
};

const getProjectsByOrganizationId = async (organizationId) => {
    const query = `
        SELECT project_id, organization_id, title, description, location, project_date
        FROM public.project
        WHERE organization_id = $1
        ORDER BY project_date ASC;
    `;
    const result = await db.query(query, [organizationId]);
    return result.rows;
};

const getProjectDetails = async (projectId) => {
    const query = `
        SELECT p.project_id, p.organization_id, p.title, p.description, p.location, p.project_date, o.name AS organization_name
        FROM public.project p
        JOIN public.organization o ON p.organization_id = o.organization_id
        WHERE p.project_id = $1;
    `;
    const result = await db.query(query, [projectId]);
    return result.rows[0] || null;
};

const getProjectsByCategoryId = async (categoryId) => {
    const query = `
        SELECT p.project_id, p.organization_id, p.title, p.description, p.location, p.project_date, o.name AS organization_name
        FROM public.project p
        JOIN public.organization o ON p.organization_id = o.organization_id
        JOIN public.project_category pc ON p.project_id = pc.project_id
        WHERE pc.category_id = $1
        ORDER BY p.project_date ASC;
    `;
    const result = await db.query(query, [categoryId]);
    return result.rows;
};

const createProject = async (organizationId, title, description, location, projectDate) => {
    const query = `
        INSERT INTO public.project (organization_id, title, description, location, project_date)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING project_id;
    `;
    const result = await db.query(query, [organizationId, title, description, location, projectDate]);
    return result.rows[0].project_id;
};

const updateProject = async (projectId, organizationId, title, description, location, projectDate) => {
    const query = `
        UPDATE public.project
        SET organization_id = $1, title = $2, description = $3, location = $4, project_date = $5
        WHERE project_id = $6
        RETURNING project_id;
    `;
    const result = await db.query(query, [organizationId, title, description, location, projectDate, projectId]);
    return result.rows[0];
};

const addVolunteerToProject = async (projectId, userId) => {
    const query = `
        INSERT INTO public.project_volunteer (project_id, user_id)
        VALUES ($1, $2)
        ON CONFLICT (project_id, user_id) DO NOTHING;
    `;
    await db.query(query, [projectId, userId]);
};

const removeVolunteerFromProject = async (projectId, userId) => {
    const query = `
        DELETE FROM public.project_volunteer
        WHERE project_id = $1 AND user_id = $2;
    `;
    await db.query(query, [projectId, userId]);
};

const isUserVolunteering = async (projectId, userId) => {
    const query = `
        SELECT 1
        FROM public.project_volunteer
        WHERE project_id = $1 AND user_id = $2;
    `;
    const result = await db.query(query, [projectId, userId]);
    return result.rows.length > 0;
};

const getProjectsByUserId = async (userId) => {
    const query = `
        SELECT p.project_id, p.organization_id, p.title, p.description, p.location, p.project_date, o.name AS organization_name
        FROM public.project p
        JOIN public.organization o ON p.organization_id = o.organization_id
        JOIN public.project_volunteer pv ON p.project_id = pv.project_id
        WHERE pv.user_id = $1
        ORDER BY p.project_date ASC;
    `;
    const result = await db.query(query, [userId]);
    return result.rows;
};

export {
    getAllProjects,
    getUpcomingProjects,
    getProjectsByOrganizationId,
    getProjectDetails,
    getProjectsByCategoryId,
    createProject,
    updateProject,
    addVolunteerToProject,
    removeVolunteerFromProject,
    isUserVolunteering,
    getProjectsByUserId
};