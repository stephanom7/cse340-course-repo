import { body, validationResult } from 'express-validator';
import {
    getAllOrganizations,
    getOrganizationDetails,
    createOrganization,
    updateOrganization
} from '../models/organizations.js';
import { getProjectsByOrganizationId } from '../models/projects.js';

const organizationValidation = [
    body('name')
        .trim()
        .notEmpty().withMessage('Organization name is required.')
        .isLength({ min: 3, max: 150 }).withMessage('Organization name must be between 3 and 150 characters.'),
    body('description')
        .trim()
        .notEmpty().withMessage('Description is required.'),
    body('contactEmail')
        .trim()
        .notEmpty().withMessage('Contact email is required.')
        .isEmail().withMessage('Please provide a valid email address.'),
    body('logoFilename')
        .trim()
        .optional({ checkFalsy: true })
        .isLength({ max: 255 }).withMessage('Logo filename must not exceed 255 characters.')
];

const showOrganizationsPage = async (req, res) => {
    const organizations = await getAllOrganizations();
    const title = 'Our Partner Organizations';
    res.render('organizations', { title, organizations });
};

const showOrganizationDetailsPage = async (req, res, next) => {
    const organizationId = req.params.id;
    const organizationDetails = await getOrganizationDetails(organizationId);

    if (!organizationDetails) {
        const err = new Error('Organization not found');
        err.status = 404;
        return next(err);
    }

    const projects = await getProjectsByOrganizationId(organizationId);
    const title = organizationDetails.name;
    res.render('organization', { title, organizationDetails, projects });
};

const showNewOrganizationForm = (req, res) => {
    res.render('new-organization', {
        title: 'Add New Organization',
        name: '',
        description: '',
        contactEmail: '',
        logoFilename: ''
    });
};

const processNewOrganizationForm = async (req, res) => {
    const errors = validationResult(req);
    const { name, description, contactEmail } = req.body;
    const logoFilename = req.body.logoFilename?.trim() || 'logo.png';

    if (!errors.isEmpty()) {
        errors.array().forEach(err => req.flash('error', err.msg));
        return res.status(400).render('new-organization', {
            title: 'Add New Organization',
            name,
            description,
            contactEmail,
            logoFilename: req.body.logoFilename || ''
        });
    }

    const newId = await createOrganization(name, description, contactEmail, logoFilename);
    req.flash('success', 'Organization created successfully!');
    res.redirect(`/organization/${newId}`);
};

const showEditOrganizationForm = async (req, res, next) => {
    const organizationId = req.params.id;
    const organization = await getOrganizationDetails(organizationId);

    if (!organization) {
        const err = new Error('Organization not found');
        err.status = 404;
        return next(err);
    }

    res.render('edit-organization', {
        title: 'Edit Organization',
        organization
    });
};

const processEditOrganizationForm = async (req, res) => {
    const errors = validationResult(req);
    const organizationId = req.params.id;
    const { name, description, contactEmail } = req.body;
    const logoFilename = req.body.logoFilename?.trim() || 'logo.png';

    if (!errors.isEmpty()) {
        errors.array().forEach(err => req.flash('error', err.msg));
        return res.status(400).render('edit-organization', {
            title: 'Edit Organization',
            organization: {
                organization_id: organizationId,
                name,
                description,
                contact_email: contactEmail,
                logo_filename: req.body.logoFilename || ''
            }
        });
    }

    await updateOrganization(organizationId, name, description, contactEmail, logoFilename);
    req.flash('success', 'Organization updated successfully!');
    res.redirect(`/organization/${organizationId}`);
};

export {
    organizationValidation,
    showOrganizationsPage,
    showOrganizationDetailsPage,
    showNewOrganizationForm,
    processNewOrganizationForm,
    showEditOrganizationForm,
    processEditOrganizationForm
};