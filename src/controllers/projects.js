import { body, validationResult } from 'express-validator';
import {
    getUpcomingProjects,
    getProjectDetails,
    createProject,
    updateProject,
    addVolunteerToProject,
    removeVolunteerFromProject,
    isUserVolunteering
} from '../models/projects.js';
import {
    getAllCategories,
    getCategoriesByProjectId,
    assignCategoriesToProject
} from '../models/categories.js';
import { getAllOrganizations } from '../models/organizations.js';

const NUMBER_OF_UPCOMING_PROJECTS = 5;

const projectValidation = [
    body('organizationId')
        .notEmpty().withMessage('Partner organization is required.')
        .isInt().withMessage('Invalid organization selected.'),
    body('title')
        .trim()
        .notEmpty().withMessage('Project title is required.')
        .isLength({ min: 3, max: 200 }).withMessage('Title must be between 3 and 200 characters.'),
    body('description')
        .trim()
        .notEmpty().withMessage('Description is required.'),
    body('location')
        .trim()
        .notEmpty().withMessage('Location is required.')
        .isLength({ max: 255 }).withMessage('Location cannot exceed 255 characters.'),
    body('projectDate')
        .notEmpty().withMessage('Project date is required.')
        .isISO8601().withMessage('Please provide a valid date.')
];

const showProjectsPage = async (req, res) => {
    const projects = await getUpcomingProjects(NUMBER_OF_UPCOMING_PROJECTS);
    const title = 'Upcoming Service Projects';
    res.render('projects', { title, projects });
};

const showProjectDetailsPage = async (req, res, next) => {
    const projectId = req.params.id;
    const projectDetails = await getProjectDetails(projectId);

    if (!projectDetails) {
        const err = new Error('Service project not found');
        err.status = 404;
        return next(err);
    }

    const categories = await getCategoriesByProjectId(projectId);
    let isVolunteering = false;

    if (req.session && req.session.user) {
        isVolunteering = await isUserVolunteering(projectId, req.session.user.user_id);
    }

    const title = projectDetails.title;
    res.render('project', { title, projectDetails, categories, isVolunteering });
};

const showNewProjectForm = async (req, res) => {
    const organizations = await getAllOrganizations();
    res.render('new-project', {
        title: 'Create New Service Project',
        organizations,
        organizationId: '',
        projectTitle: '',
        description: '',
        location: '',
        projectDate: ''
    });
};

const processNewProjectForm = async (req, res) => {
    const errors = validationResult(req);
    const { organizationId, title, description, location, projectDate } = req.body;

    if (!errors.isEmpty()) {
        errors.array().forEach(err => req.flash('error', err.msg));
        const organizations = await getAllOrganizations();
        return res.status(400).render('new-project', {
            title: 'Create New Service Project',
            organizations,
            organizationId,
            projectTitle: title,
            description,
            location,
            projectDate
        });
    }

    const newId = await createProject(organizationId, title, description, location, projectDate);
    req.flash('success', 'Service project created successfully!');
    res.redirect(`/project/${newId}`);
};

const showEditProjectForm = async (req, res, next) => {
    const projectId = req.params.id;
    const project = await getProjectDetails(projectId);

    if (!project) {
        const err = new Error('Service project not found');
        err.status = 404;
        return next(err);
    }

    const organizations = await getAllOrganizations();
    res.render('edit-project', {
        title: 'Edit Service Project',
        project,
        organizations
    });
};

const processEditProjectForm = async (req, res) => {
    const errors = validationResult(req);
    const projectId = req.params.id;
    const { organizationId, title, description, location, projectDate } = req.body;

    if (!errors.isEmpty()) {
        errors.array().forEach(err => req.flash('error', err.msg));
        const organizations = await getAllOrganizations();
        return res.status(400).render('edit-project', {
            title: 'Edit Service Project',
            organizations,
            project: {
                project_id: projectId,
                organization_id: organizationId,
                title,
                description,
                location,
                project_date: projectDate
            }
        });
    }

    await updateProject(projectId, organizationId, title, description, location, projectDate);
    req.flash('success', 'Service project updated successfully!');
    res.redirect(`/project/${projectId}`);
};

const showAssignCategoriesForm = async (req, res, next) => {
    const projectId = req.params.id;
    const projectDetails = await getProjectDetails(projectId);

    if (!projectDetails) {
        const err = new Error('Service project not found');
        err.status = 404;
        return next(err);
    }

    const allCategories = await getAllCategories();
    const assignedCategories = await getCategoriesByProjectId(projectId);
    const assignedCategoryIds = assignedCategories.map(c => c.category_id);

    res.render('assign-categories', {
        title: 'Assign Categories to Project',
        projectDetails,
        allCategories,
        assignedCategoryIds
    });
};

const processAssignCategoriesForm = async (req, res) => {
    const projectId = req.params.id;
    let { categoryIds } = req.body;

    if (!categoryIds) {
        categoryIds = [];
    } else if (!Array.isArray(categoryIds)) {
        categoryIds = [categoryIds];
    }

    await assignCategoriesToProject(projectId, categoryIds);
    req.flash('success', 'Project categories updated successfully!');
    res.redirect(`/project/${projectId}`);
};

const processVolunteerSignup = async (req, res, next) => {
    try {
        const projectId = req.params.id;
        const userId = req.session.user.user_id;

        const projectDetails = await getProjectDetails(projectId);
        if (!projectDetails) {
            const err = new Error('Service project not found');
            err.status = 404;
            return next(err);
        }

        await addVolunteerToProject(projectId, userId);
        req.flash('success', 'You have signed up to volunteer for this project!');
        res.redirect(`/project/${projectId}`);
    } catch (error) {
        next(error);
    }
};

const processVolunteerRemoval = async (req, res, next) => {
    try {
        const projectId = req.params.id;
        const userId = req.session.user.user_id;

        await removeVolunteerFromProject(projectId, userId);
        req.flash('success', 'You have been removed as a volunteer for this project.');

        if (req.query.redirect === 'dashboard') {
            return res.redirect('/dashboard');
        }
        res.redirect(`/project/${projectId}`);
    } catch (error) {
        next(error);
    }
};

export {
    projectValidation,
    showProjectsPage,
    showProjectDetailsPage,
    showNewProjectForm,
    processNewProjectForm,
    showEditProjectForm,
    processEditProjectForm,
    showAssignCategoriesForm,
    processAssignCategoriesForm,
    processVolunteerSignup,
    processVolunteerRemoval
};