import { Injectable } from '@nestjs/common'

import { PrismaService } from '../prisma/prisma.service'

import { CreateProductDto } from './dto/create-product.dto'

import { UpdateProductDto } from './dto/update-product.dto'

@Injectable()
export class ProductsService {

  constructor(

    private prisma:
    PrismaService,
  ) {}

  /* #########################################################
     FIND ALL PRODUCTS
   ######################################################### */

  async findAll(
    storeId?: string,
  ) {

    const where: any = {}

    if (storeId) {

      where.storeId = storeId
    }

    return this.prisma.product.findMany({

      where,

      orderBy: {

        createdAt:
          'desc',
      },
    })
  }

  /* #########################################################
     CREATE PRODUCT
   ######################################################### */

  async create(

    data: CreateProductDto,

    storeId?: string,
  ) {

    return this.prisma.product.create({

      data: {

        /* ###################################################
           BASIC
        ################################################### */

        name:
          data.name,

        description:
          data.description,

        category:
          data.category,

        /* ###################################################
           PRICING
        ################################################### */

        price:
          Number(data.price),
	
        weightKg:
          Number(data.weightKg || 0),

        /* ###################################################
           INVENTORY
        ################################################### */

        stock:
          Number(data.stock),

        active:
          data.active ?? true,

        /* ###################################################
           MEDIA
        ################################################### */

        imageUrl:
          data.imageUrl,

        /* ###################################################
           TENANT
        ################################################### */

        ...(storeId && {
          storeId,
        }),
      },
    })
  }

  /* #########################################################
     UPDATE PRODUCT
   ######################################################### */

  async update(

    id: string,

    data: UpdateProductDto,

    storeId?: string,
  ) {

    const where: any = { id }

    if (storeId) {

      where.storeId = storeId
    }

    return this.prisma.product.update({

      where,

      data: {

        /* ###################################################
           BASIC
        ################################################### */

        ...(data.name !== undefined && {

          name:
            data.name,
        }),

        ...(data.description !== undefined && {

          description:
            data.description,
        }),

        ...(data.category !== undefined && {

          category:
            data.category,
        }),

        /* ###################################################
           PRICING
        ################################################### */

        ...(data.price !== undefined && {

          price:
            Number(data.price),
        }),

        ...(data.weightKg !== undefined && {

          weightKg:
            Number(data.weightKg),
        }),

        /* ###################################################
           INVENTORY
        ################################################### */

        ...(data.stock !== undefined && {

          stock:
            Number(data.stock),
        }),

        ...(data.active !== undefined && {

          active:
            data.active,
        }),

        /* ###################################################
           MEDIA
        ################################################### */

        ...(data.imageUrl !== undefined && {

          imageUrl:
            data.imageUrl,
        }),
      },
    })
  }

  /* #########################################################
     DELETE PRODUCT
   ######################################################### */

  async delete(
    id: string,
    storeId?: string,
  ) {

    const where: any = { id }

    if (storeId) {

      where.storeId = storeId
    }

    return this.prisma.product.delete({

      where,
    })
  }
}
