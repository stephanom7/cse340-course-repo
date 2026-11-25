import { body, validationResult } from 'express-validator';
import {
    getAllCategories,
    getCategoryById,
    createCategory,
    updateCategory
} from '../models/categories.js';
import { getProjectsByCategoryId } from '../models/projects.js';

const categoryValidation = [
    body('name')
        .trim()
        .notEmpty().withMessage('Category name is required.')
        .isLength({ min: 3, max: 100 }).withMessage('Category name must be between 3 and 100 characters.')
];

const showCategoriesPage = async (req, res) => {
    const categories = await getAllCategories();
    const title = 'Service Project Categories';
    res.render('categories', { title, categories });
};

const showCategoryDetailsPage = async (req, res, next) => {
    const categoryId = req.params.id;
    const categoryDetails = await getCategoryById(categoryId);

    if (!categoryDetails) {
        const err = new Error('Category not found');
        err.status = 404;
        return next(err);
    }

    const projects = await getProjectsByCategoryId(categoryId);
    const title = `${categoryDetails.name} Projects`;
    res.render('category', { title, categoryDetails, projects });
};

const showNewCategoryForm = (req, res) => {
    res.render('new-category', {
        title: 'Create New Category',
        name: ''
    });
};

const processNewCategoryForm = async (req, res) => {
    const errors = validationResult(req);
    const { name } = req.body;

    if (!errors.isEmpty()) {
        errors.array().forEach(error => req.flash('error', error.msg));
        return res.status(400).render('new-category', {
            title: 'Create New Category',
            name
        });
    }

    try {
        await createCategory(name);
        req.flash('success', 'Category created successfully!');
        res.redirect('/categories');
    } catch (error) {
        if (error.code === '23505') {
            req.flash('error', 'That category name already exists.');
            return res.status(400).render('new-category', {
                title: 'Create New Category',
                name
            });
        }
        throw error;
    }
};

const showEditCategoryForm = async (req, res, next) => {
    const categoryId = req.params.id;
    const category = await getCategoryById(categoryId);

    if (!category) {
        const err = new Error('Category not found');
        err.status = 404;
        return next(err);
    }

    res.render('edit-category', {
        title: 'Edit Category',
        category
    });
};

const processEditCategoryForm = async (req, res) => {
    const errors = validationResult(req);
    const categoryId = req.params.id;
    const { name } = req.body;

    if (!errors.isEmpty()) {
        errors.array().forEach(error => req.flash('error', error.msg));
        return res.status(400).render('edit-category', {
            title: 'Edit Category',
            category: { category_id: categoryId, name }
        });
    }

    try {
        await updateCategory(categoryId, name);
        req.flash('success', 'Category updated successfully!');
        res.redirect(`/category/${categoryId}`);
    } catch (error) {
        if (error.code === '23505') {
            req.flash('error', 'That category name already exists.');
            return res.status(400).render('edit-category', {
                title: 'Edit Category',
                category: { category_id: categoryId, name }
            });
        }
        throw error;
    }
};

export {
    categoryValidation,
    showCategoriesPage,
    showCategoryDetailsPage,
    showNewCategoryForm,
    processNewCategoryForm,
    showEditCategoryForm,
    processEditCategoryForm
};